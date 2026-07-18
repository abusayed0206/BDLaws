use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager};

// ── Event payloads ────────────────────────────────────────────────────────────

#[derive(Clone, Serialize, Deserialize)]
pub struct AiToken {
    pub token: String,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct Source {
    pub act_title: String,
    pub section_heading: Option<String>,
    pub snippet: String,
    pub act_id: i32,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct AiDone {
    pub answer: String,
    pub sources: Vec<Source>,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct AiError {
    pub message: String,
}

// ── Provider metadata ─────────────────────────────────────────────────────────

const PROVIDERS: &[&str] = &["openai", "anthropic", "google"];

// ── Commands ───────────────────────────────────────────────────────────────────

/// Ask the AI a question about Bangladeshi law.
///
/// The RAG pipeline runs in a background task and emits events:
/// - `ai-token`   – streamed text tokens (AiToken)
/// - `ai-done`    – final answer + sources (AiDone)
/// - `ai-error`   – error message (AiError)
#[tauri::command]
pub async fn ask_ai(
    app: AppHandle,
    provider: String,
    model: String,
    question: String,
) -> Result<(), String> {
    // Validate provider
    if !PROVIDERS.contains(&provider.as_str()) {
        return Err(format!(
            "Unknown provider: {}. Supported: {}",
            provider,
            PROVIDERS.join(", ")
        ));
    }

    // Validate question
    if question.trim().is_empty() {
        return Err("Question cannot be empty.".into());
    }

    // Spawn background task for streaming
    let app_clone = app.clone();
    tokio::spawn(async move {
        if let Err(e) = run_rag_pipeline(&app_clone, &provider, &model, &question).await {
            let _ = app_clone.emit("ai-error", AiError { message: e });
        }
    });

    Ok(())
}

// ── RAG pipeline ───────────────────────────────────────────────────────────────

async fn run_rag_pipeline(
    app: &AppHandle,
    provider: &str,
    model: &str,
    question: &str,
) -> Result<(), String> {
    // 1. Get the API key from the OS keychain
    let api_key = crate::secrets::get_api_key(provider.to_string())?;

    // 2. Search relevant context via FTS5
    let sources = search_relevant_context(app, question)?;

    // 3. Build the RAG prompt
    let (system_prompt, user_prompt) = build_rag_prompt(question, &sources);

    // 4. Stream from the chosen provider
    match provider {
        "openai" => {
            stream_openai(app, &api_key, model, &system_prompt, &user_prompt, sources).await
        }
        "anthropic" => {
            stream_anthropic(app, &api_key, model, &system_prompt, &user_prompt, sources).await
        }
        "google" => {
            stream_google(app, &api_key, model, &system_prompt, &user_prompt, sources).await
        }
        _ => Err("Unknown provider".into()),
    }
}

// ── FTS5 context search ────────────────────────────────────────────────────────

fn search_relevant_context(app: &AppHandle, question: &str) -> Result<Vec<Source>, String> {
    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Path error: {}", e))?;
    let db_path = app_data_dir.join("laws.sqlite");

    let conn = rusqlite::Connection::open(&db_path).map_err(|e| format!("DB error: {}", e))?;

    // Escape double-quotes for FTS5 phrase syntax, then wrap in quotes
    let escaped = question.replace('"', "\"\"");
    let fts_query = format!("\"{}\"", escaped);

    let mut stmt = conn
        .prepare(
            "SELECT a.id, a.title, s.heading, snippet(sections_fts, 1, '', '', '...', 40)
             FROM sections_fts
             JOIN sections s ON sections_fts.rowid = s.id
             JOIN acts a ON s.act_id = a.id
             WHERE sections_fts MATCH ?1
             ORDER BY rank
             LIMIT 10",
        )
        .map_err(|e| format!("Query error: {}", e))?;

    let sources: Vec<Source> = stmt
        .query_map([&fts_query], |row| {
            Ok(Source {
                act_id: row.get(0)?,
                act_title: row.get(1)?,
                section_heading: row.get(2)?,
                snippet: row.get(3)?,
            })
        })
        .map_err(|e| format!("Query error: {}", e))?
        .filter_map(|r| r.ok())
        .collect();

    Ok(sources)
}

// ── Prompt builder ─────────────────────────────────────────────────────────────

fn build_rag_prompt(question: &str, sources: &[Source]) -> (String, String) {
    // Empty-context case
    if sources.is_empty() {
        let system = String::from(
            "You are a legal reference assistant for Bangladeshi laws. \
             No relevant law excerpts were found in the local database for this question. \
             Tell the user: 'I cannot find this information in the local law database. \
             Please try rephrasing your question or consult official sources.' \
             Do not answer from your own training data.",
        );
        let user = format!("Question: {}", question);
        return (system, user);
    }

    // Build context from database results
    let mut context = String::new();
    for (i, src) in sources.iter().enumerate() {
        context.push_str(&format!(
            "[Source {}] {} — {}\n{}\n\n",
            i + 1,
            src.act_title,
            src.section_heading.as_deref().unwrap_or("General"),
            src.snippet
        ));
    }

    let system = format!(
        "You are a legal reference assistant for Bangladeshi laws. Answer questions \
         ONLY based on the provided law excerpts below. For each part of your answer, \
         cite which source number(s) you used (e.g., [Source 1], [Source 3]). \
         If the provided excerpts do not contain enough information to answer the \
         question, say clearly: 'I cannot find this information in the local law \
         database. Please try a different search or consult official sources.' \
         Never make up legal information or answer from your own training data. \
         The excerpts may contain Bengali text — read and reference it when relevant.\n\n\
         RELEVANT LAW EXCERPTS:\n{}",
        context
    );

    let user = format!(
        "Question: {}\n\nProvide a concise answer based on the excerpts above. \
         Always cite source numbers. If the excerpts don't cover the question, \
         say so clearly.",
        question
    );

    (system, user)
}

// ── OpenAI streaming ───────────────────────────────────────────────────────────

async fn stream_openai(
    app: &AppHandle,
    api_key: &str,
    model: &str,
    system: &str,
    user: &str,
    sources: Vec<Source>,
) -> Result<(), String> {
    let client = reqwest::Client::new();

    let body = serde_json::json!({
        "model": model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user}
        ],
        "stream": true,
        "temperature": 0.3,
        "max_tokens": 2048
    });

    let response = client
        .post("https://api.openai.com/v1/chat/completions")
        .header("Authorization", format!("Bearer {}", api_key))
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("OpenAI request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let err_body = response.text().await.unwrap_or_default();
        return Err(format!("OpenAI error {}: {}", status, err_body));
    }

    let mut answer = String::new();
    let mut stream = response.bytes_stream();

    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| format!("Stream error: {}", e))?;
        let text = String::from_utf8_lossy(&chunk);

        for raw_line in text.lines() {
            let line = raw_line.trim();
            if line.is_empty() || !line.starts_with("data: ") {
                continue;
            }
            let data = &line[6..]; // strip "data: " prefix
            if data == "[DONE]" {
                break;
            }
            if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(data) {
                if let Some(content) = parsed["choices"][0]["delta"]["content"].as_str() {
                    answer.push_str(content);
                    let _ = app.emit(
                        "ai-token",
                        AiToken {
                            token: content.to_string(),
                        },
                    );
                }
            }
        }
    }

    let _ = app.emit("ai-done", AiDone { answer, sources });
    Ok(())
}

// ── Anthropic streaming ────────────────────────────────────────────────────────

async fn stream_anthropic(
    app: &AppHandle,
    api_key: &str,
    model: &str,
    system: &str,
    user: &str,
    sources: Vec<Source>,
) -> Result<(), String> {
    let client = reqwest::Client::new();

    let body = serde_json::json!({
        "model": model,
        "system": system,
        "messages": [
            {"role": "user", "content": user}
        ],
        "stream": true,
        "max_tokens": 2048,
        "temperature": 0.3
    });

    let response = client
        .post("https://api.anthropic.com/v1/messages")
        .header("x-api-key", api_key)
        .header("anthropic-version", "2023-06-01")
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Anthropic request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let err_body = response.text().await.unwrap_or_default();
        return Err(format!("Anthropic error {}: {}", status, err_body));
    }

    let mut answer = String::new();
    let mut stream = response.bytes_stream();

    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| format!("Stream error: {}", e))?;
        let text = String::from_utf8_lossy(&chunk);

        for raw_line in text.lines() {
            let line = raw_line.trim();
            if line.is_empty() || !line.starts_with("data: ") {
                continue;
            }
            let data = &line[6..];
            if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(data) {
                // Anthropic SSE: "content_block_delta" type carries text deltas
                if parsed["type"] == "content_block_delta" {
                    if let Some(text_delta) = parsed["delta"]["text"].as_str() {
                        answer.push_str(text_delta);
                        let _ = app.emit(
                            "ai-token",
                            AiToken {
                                token: text_delta.to_string(),
                            },
                        );
                    }
                }
            }
        }
    }

    let _ = app.emit("ai-done", AiDone { answer, sources });
    Ok(())
}

// ── Google Gemini streaming ────────────────────────────────────────────────────

async fn stream_google(
    app: &AppHandle,
    api_key: &str,
    model: &str,
    system: &str,
    user: &str,
    sources: Vec<Source>,
) -> Result<(), String> {
    let client = reqwest::Client::new();

    // Google uses the API key as a query parameter for Gemini
    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/{}:streamGenerateContent?key={}&alt=sse",
        model, api_key
    );

    let body = serde_json::json!({
        "systemInstruction": {
            "parts": [{"text": system}]
        },
        "contents": [
            {
                "parts": [{"text": user}]
            }
        ],
        "generationConfig": {
            "temperature": 0.3,
            "maxOutputTokens": 2048
        }
    });

    let response = client
        .post(&url)
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Google request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let err_body = response.text().await.unwrap_or_default();
        return Err(format!("Google error {}: {}", status, err_body));
    }

    let mut answer = String::new();
    let mut stream = response.bytes_stream();

    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| format!("Stream error: {}", e))?;
        let text = String::from_utf8_lossy(&chunk);

        for raw_line in text.lines() {
            let line = raw_line.trim();
            if line.is_empty() {
                continue;
            }
            // Strip "data: " prefix if present (for alt=sse)
            let json_str = if let Some(data) = line.strip_prefix("data: ") {
                data
            } else {
                line
            };
            if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(json_str) {
                if let Some(candidates) = parsed["candidates"].as_array() {
                    for candidate in candidates {
                        if let Some(parts) = candidate["content"]["parts"].as_array() {
                            for part in parts {
                                if let Some(text_delta) = part["text"].as_str() {
                                    answer.push_str(text_delta);
                                    let _ = app.emit(
                                        "ai-token",
                                        AiToken {
                                            token: text_delta.to_string(),
                                        },
                                    );
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    let _ = app.emit("ai-done", AiDone { answer, sources });
    Ok(())
}

mod ai;
mod db;
mod download;
mod queries;
mod secrets;
mod update;
mod updater;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                // Explicitly set the window icon at runtime so the taskbar
                // and Task Manager always show the correct icon even when
                // the binary has not been fully rebuilt yet.
                let icon = tauri::image::Image::from_bytes(
                    include_bytes!("../icons/icon.png")
                ).expect("Failed to load icon");
                let _ = window.set_icon(icon);
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            download::download_laws,
            download::export_database,
            queries::check_db_ready,
            queries::list_volumes,
            queries::list_acts,
            queries::get_act,
            queries::search,
            queries::list_all_acts,
            queries::list_acts_by_volume,
            queries::list_acts_by_year,
            queries::list_years,
            update::perform_update,
            secrets::save_api_key,
            secrets::get_api_key,
            secrets::delete_api_key,
            secrets::has_api_key,
            ai::ask_ai,
            updater::check_for_update,
            updater::notify_update_available,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

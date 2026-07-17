use keyring::Entry;

const SERVICE_NAME: &str = "BDLaws";

/// Store an API key for a provider in the OS keychain.
#[tauri::command]
pub fn save_api_key(provider: String, api_key: String) -> Result<(), String> {
    let entry =
        Entry::new(SERVICE_NAME, &provider).map_err(|e| format!("Keychain access error: {}", e))?;
    entry
        .set_password(&api_key)
        .map_err(|e| format!("Failed to save API key: {}", e))?;
    Ok(())
}

/// Retrieve an API key for a provider from the OS keychain.
#[tauri::command]
pub fn get_api_key(provider: String) -> Result<String, String> {
    let entry =
        Entry::new(SERVICE_NAME, &provider).map_err(|e| format!("Keychain access error: {}", e))?;
    entry.get_password().map_err(|e| match e {
        keyring::Error::NoEntry => {
            format!(
                "No API key found for {}. Add one in Settings.",
                provider
            )
        }
        _ => format!("Failed to read API key: {}", e),
    })
}

/// Delete an API key for a provider from the OS keychain.
#[tauri::command]
pub fn delete_api_key(provider: String) -> Result<(), String> {
    let entry =
        Entry::new(SERVICE_NAME, &provider).map_err(|e| format!("Keychain access error: {}", e))?;
    entry
        .delete_credential()
        .map_err(|e| format!("Failed to delete API key: {}", e))?;
    Ok(())
}

/// Check whether a provider has a stored API key.
#[tauri::command]
pub fn has_api_key(provider: String) -> Result<bool, String> {
    let entry =
        Entry::new(SERVICE_NAME, &provider).map_err(|e| format!("Keychain access error: {}", e))?;
    match entry.get_password() {
        Ok(_) => Ok(true),
        Err(keyring::Error::NoEntry) => Ok(false),
        Err(e) => Err(format!("Keychain error: {}", e)),
    }
}

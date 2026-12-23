mod ai;
mod db;
mod download;
mod queries;
mod secrets;
mod updater;

/// Back on Android's first screen.
#[tauri::command]
fn close_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            close_app,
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
            secrets::save_api_key,
            secrets::get_api_key,
            secrets::delete_api_key,
            secrets::has_api_key,
            ai::ask_ai,
            updater::check_for_update,
            updater::perform_update,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

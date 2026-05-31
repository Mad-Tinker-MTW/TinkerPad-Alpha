mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::open_folder_dialog,
            commands::read_directory,
            commands::read_file,
            commands::save_file,
            commands::get_recent_folders,
            commands::set_recent_folders,
            commands::load_workspaces,
            commands::save_workspaces,
            commands::export_html,
            commands::show_confirm,
            commands::save_file_as,
            commands::load_settings,
            commands::save_settings,
            commands::export_pdf,
            commands::run_file,
            commands::create_file,
            commands::create_folder,
            commands::rename_path,
            commands::delete_path,
            commands::open_in_explorer,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

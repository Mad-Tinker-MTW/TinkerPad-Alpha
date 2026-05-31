mod commands;

use tauri::Emitter;
#[cfg(target_os = "windows")]
use tauri::Manager;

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

            // Disable WebView2 browser accelerator keys so Ctrl+W and other
            // browser shortcuts reach our JavaScript keydown handler instead
            // of being silently consumed by WebView2.
            #[cfg(target_os = "windows")]
            {
                let window = app.get_webview_window("main").unwrap();
                window.with_webview(|webview| {
                    use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2Settings3;
                    use windows_core::Interface;
                    unsafe {
                        let controller = webview.controller();
                        let wv2 = controller.CoreWebView2().unwrap();
                        let settings = wv2.Settings().unwrap();
                        if let Ok(s3) = settings.cast::<ICoreWebView2Settings3>() {
                            let _ = s3.SetAreBrowserAcceleratorKeysEnabled(false);
                        }
                    }
                }).unwrap();
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            match event {
                tauri::WindowEvent::CloseRequested { api, .. } => {
                    if commands::EXIT_CONFIRMED.load(std::sync::atomic::Ordering::Relaxed) {
                        // Close confirmed — let WM_CLOSE → WM_DESTROY proceed normally
                        return;
                    }
                    api.prevent_close();
                    let _ = window.emit("app-close-requested", ());
                }
                tauri::WindowEvent::Destroyed => {
                    // WRY has called ICoreWebView2Controller::Close() by this point.
                    // Sleep briefly to let compositor threads finish destroying
                    // Chrome_WidgetWin_0 windows so UnregisterClass succeeds cleanly.
                    std::thread::sleep(std::time::Duration::from_millis(100));
                    std::process::exit(0);
                }
                _ => {}
            }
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
            commands::force_exit,
            commands::load_runner_config,
            commands::save_runner_config,
            commands::search_in_folder,
            commands::get_wikilink_targets,
            commands::get_backlinks,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

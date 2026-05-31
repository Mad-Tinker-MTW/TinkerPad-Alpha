use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;
use std::time::{Duration, Instant};
use tauri::AppHandle;
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

pub static EXIT_CONFIRMED: AtomicBool = AtomicBool::new(false);

const SUPPORTED_EXTENSIONS: &[&str] = &[
    "md", "txt", "json", "csv", "log",
    "yaml", "yml", "toml", "ini",
    "html", "css", "js", "ts",
    "py", "cpp", "c", "h", "hpp",
    "rs", "java",
];

const SKIP_SEARCH_DIRS: &[&str] = &[
    ".git", "node_modules", "target", ".svelte-kit",
    "dist", "build", ".next", "__pycache__", ".cache",
];

const RECENT_FOLDERS_FILE: &str = "recent_folders.json";
const WORKSPACES_FILE: &str = "workspaces.json";
const SETTINGS_FILE: &str = "settings.json";
const RUNNERS_FILE: &str = "runners.json";
const MAX_RECENT: usize = 10;

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Workspace {
    pub id: String,
    pub name: String,
    pub path: String,
    pub pinned: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase", default)]
pub struct AppSettings {
    pub theme: String,
    pub font_size: u32,
    pub line_numbers: bool,
    pub word_wrap: bool,
    pub autosave: bool,
    pub default_mode: String,
    pub font_family: String,
    pub line_height: String,
}

impl Default for AppSettings {
    fn default() -> Self {
        AppSettings {
            theme: "dark".to_string(),
            font_size: 14,
            line_numbers: true,
            word_wrap: true,
            autosave: false,
            default_mode: "split".to_string(),
            font_family: "Consolas".to_string(),
            line_height: "1.6".to_string(),
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct FileNode {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub children: Option<Vec<FileNode>>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct RunnerEntry {
    pub ext: String,
    pub command: String,
}

// --- open_folder_dialog ---

#[tauri::command]
pub fn open_folder_dialog(app: AppHandle) -> Result<Option<String>, String> {
    let folder = app.dialog().file().blocking_pick_folder();
    Ok(folder.map(|fp| fp.to_string()))
}

// --- read_directory ---

#[tauri::command]
pub fn read_directory(path: String) -> Result<Vec<FileNode>, String> {
    let dir = Path::new(&path);
    if !dir.exists() {
        return Err(format!("Path does not exist: {}", path));
    }
    if !dir.is_dir() {
        return Err(format!("Not a directory: {}", path));
    }
    read_dir_recursive(dir)
}

fn read_dir_recursive(dir: &Path) -> Result<Vec<FileNode>, String> {
    let entries = fs::read_dir(dir)
        .map_err(|e| format!("Cannot read directory: {}", e))?;

    let mut nodes: Vec<FileNode> = Vec::new();

    for entry in entries.flatten() {
        let path = entry.path();
        let name = match path.file_name().and_then(|n| n.to_str()) {
            Some(n) => n.to_string(),
            None => continue,
        };

        // Skip hidden entries
        if name.starts_with('.') {
            continue;
        }

        if path.is_dir() {
            let children = read_dir_recursive(&path).ok();
            nodes.push(FileNode {
                name,
                path: path.to_string_lossy().to_string(),
                is_dir: true,
                children,
            });
        } else if path.is_file() {
            let ext = path
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("");
            if SUPPORTED_EXTENSIONS.contains(&ext) {
                nodes.push(FileNode {
                    name,
                    path: path.to_string_lossy().to_string(),
                    is_dir: false,
                    children: None,
                });
            }
        }
    }

    // Dirs first, then files; each group sorted case-insensitively
    nodes.sort_by(|a, b| match (a.is_dir, b.is_dir) {
        (true, false) => std::cmp::Ordering::Less,
        (false, true) => std::cmp::Ordering::Greater,
        _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
    });

    Ok(nodes)
}

// --- save_file ---

#[tauri::command]
pub fn save_file(path: String, content: String) -> Result<(), String> {
    let file_path = Path::new(&path);

    if !file_path.exists() {
        return Err(format!("File does not exist: {}", path));
    }
    if !file_path.is_file() {
        return Err(format!("Not a file: {}", path));
    }

    let ext = file_path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("");
    if !SUPPORTED_EXTENSIONS.contains(&ext) {
        return Err(format!("Unsupported file type: .{}", ext));
    }

    fs::write(file_path, content).map_err(|e| format!("Failed to save file: {}", e))
}

// --- read_file ---

#[tauri::command]
pub fn read_file(path: String) -> Result<String, String> {
    let file_path = Path::new(&path);

    if !file_path.exists() {
        return Err(format!("File does not exist: {}", path));
    }
    if !file_path.is_file() {
        return Err(format!("Not a file: {}", path));
    }

    let ext = file_path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("");
    if !SUPPORTED_EXTENSIONS.contains(&ext) {
        return Err(format!("Unsupported file type: .{}", ext));
    }

    fs::read_to_string(file_path).map_err(|e| format!("Failed to read file: {}", e))
}

// --- recent folders ---

fn recent_folders_path(app: &AppHandle) -> Result<PathBuf, String> {
    let data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Cannot resolve app data dir: {}", e))?;
    Ok(data_dir.join(RECENT_FOLDERS_FILE))
}

#[tauri::command]
pub fn get_recent_folders(app: AppHandle) -> Result<Vec<String>, String> {
    let path = recent_folders_path(&app)?;
    if !path.exists() {
        return Ok(Vec::new());
    }
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read recent folders: {}", e))?;
    serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse recent folders: {}", e))
}

#[tauri::command]
pub fn set_recent_folders(app: AppHandle, folders: Vec<String>) -> Result<(), String> {
    let path = recent_folders_path(&app)?;

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create app data dir: {}", e))?;
    }

    let trimmed: Vec<String> = folders.into_iter().take(MAX_RECENT).collect();
    let content = serde_json::to_string_pretty(&trimmed)
        .map_err(|e| format!("Failed to serialize folders: {}", e))?;
    fs::write(&path, content).map_err(|e| format!("Failed to write recent folders: {}", e))
}

// --- workspaces ---

fn workspaces_path(app: &AppHandle) -> Result<PathBuf, String> {
    let data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Cannot resolve app data dir: {}", e))?;
    Ok(data_dir.join(WORKSPACES_FILE))
}

#[tauri::command]
pub fn load_workspaces(app: AppHandle) -> Result<Vec<Workspace>, String> {
    let path = workspaces_path(&app)?;
    if !path.exists() {
        return Ok(Vec::new());
    }
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read workspaces: {}", e))?;
    serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse workspaces: {}", e))
}

#[tauri::command]
pub fn save_workspaces(app: AppHandle, workspaces: Vec<Workspace>) -> Result<(), String> {
    let path = workspaces_path(&app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create app data dir: {}", e))?;
    }
    let content = serde_json::to_string_pretty(&workspaces)
        .map_err(|e| format!("Failed to serialize workspaces: {}", e))?;
    fs::write(&path, content).map_err(|e| format!("Failed to write workspaces: {}", e))
}

// --- export_html ---

#[tauri::command]
pub fn export_html(app: AppHandle, default_name: String, html: String) -> Result<Option<String>, String> {
    let result = app.dialog()
        .file()
        .set_file_name(&default_name)
        .add_filter("HTML", &["html"])
        .add_filter("All Files", &["*"])
        .blocking_save_file();

    match result {
        Some(fp) => {
            let path_str = fp.to_string();
            fs::write(&path_str, html)
                .map_err(|e| format!("Failed to write HTML export: {}", e))?;
            Ok(Some(path_str))
        }
        None => Ok(None),
    }
}

// --- show_confirm ---

#[tauri::command]
pub fn show_confirm(app: AppHandle, message: String) -> Result<bool, String> {
    use tauri_plugin_dialog::MessageDialogButtons;
    Ok(app.dialog()
        .message(&message)
        .title("TinkerPad")
        .buttons(MessageDialogButtons::YesNo)
        .blocking_show())
}

// --- save_file_as ---

#[tauri::command]
pub fn save_file_as(app: AppHandle, default_name: String, content: String) -> Result<Option<String>, String> {
    let result = app.dialog()
        .file()
        .set_file_name(&default_name)
        .add_filter("Markdown", &["md"])
        .add_filter("Text", &["txt"])
        .add_filter("HTML", &["html"])
        .add_filter("JavaScript", &["js"])
        .add_filter("TypeScript", &["ts"])
        .add_filter("Python", &["py"])
        .add_filter("Rust", &["rs"])
        .add_filter("C++", &["cpp"])
        .add_filter("C", &["c"])
        .add_filter("JSON", &["json"])
        .add_filter("CSV", &["csv"])
        .add_filter("YAML", &["yaml"])
        .add_filter("All Files", &["*"])
        .blocking_save_file();

    match result {
        Some(fp) => {
            let path_str = fp.to_string();
            fs::write(&path_str, content)
                .map_err(|e| format!("Failed to write file: {}", e))?;
            Ok(Some(path_str))
        }
        None => Ok(None),
    }
}

// --- export_pdf ---

fn find_project_root() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    eprintln!("[export_pdf] current_exe: {:?}", exe);
    let mut dir = exe.parent()?.to_path_buf();
    loop {
        if dir.join("package.json").exists() {
            return Some(dir);
        }
        let parent = match dir.parent() {
            Some(p) => p.to_path_buf(),
            None => return None,
        };
        dir = parent;
    }
}

fn find_bun() -> String {
    // Check common Windows bun install location first
    if let Ok(profile) = std::env::var("USERPROFILE") {
        let candidate = PathBuf::from(&profile).join(".bun").join("bin").join("bun.exe");
        if candidate.exists() {
            return candidate.to_string_lossy().to_string();
        }
    }
    // Fall back to PATH resolution
    "bun".to_string()
}

fn show_error_dialog(app: &AppHandle, msg: &str) {
    use tauri_plugin_dialog::MessageDialogButtons;
    eprintln!("[export_pdf] ERROR: {}", msg);
    app.dialog()
        .message(msg)
        .title("PDF Export Error")
        .buttons(MessageDialogButtons::Ok)
        .blocking_show();
}

#[tauri::command]
pub fn export_pdf(app: AppHandle, default_name: String, html: String) -> Result<Option<String>, String> {
    let result = app.dialog()
        .file()
        .set_file_name(&default_name)
        .add_filter("PDF", &["pdf"])
        .add_filter("All Files", &["*"])
        .blocking_save_file();

    let pdf_path = match result {
        Some(fp) => fp.to_string(),
        None => return Ok(None),
    };

    let temp_dir = std::env::temp_dir();
    let temp_html = temp_dir.join("tinkerpad_export.html");
    fs::write(&temp_html, &html)
        .map_err(|e| format!("Failed to write temp HTML: {}", e))?;

    let project_root = match find_project_root() {
        Some(r) => r,
        None => {
            let _ = fs::remove_file(&temp_html);
            let msg = "Cannot locate project root (no package.json in ancestor dirs)".to_string();
            show_error_dialog(&app, &msg);
            return Err(msg);
        }
    };
    eprintln!("[export_pdf] project_root: {:?}", project_root);

    let script_path = project_root.join("src").join("scripts").join("exportPdf.ts");
    eprintln!("[export_pdf] script_path: {:?}  exists={}", script_path, script_path.exists());

    if !script_path.exists() {
        let _ = fs::remove_file(&temp_html);
        let msg = format!("Export script not found: {}", script_path.display());
        show_error_dialog(&app, &msg);
        return Err(msg);
    }

    let bun_cmd = find_bun();
    eprintln!("[export_pdf] bun: {}", bun_cmd);
    eprintln!("[export_pdf] cwd: {:?}", project_root);
    eprintln!("[export_pdf] temp_html: {:?}", temp_html);
    eprintln!("[export_pdf] pdf_path: {}", pdf_path);

    let spawn_result = std::process::Command::new(&bun_cmd)
        .arg(script_path.to_string_lossy().as_ref())
        .arg(temp_html.to_string_lossy().as_ref())
        .arg(&pdf_path)
        .current_dir(&project_root)
        .env("PATH", enriched_path())
        .stderr(Stdio::piped())
        .spawn();

    let mut child = match spawn_result {
        Ok(c) => c,
        Err(e) => {
            let _ = fs::remove_file(&temp_html);
            let msg = format!("Failed to spawn bun ({}): {}", bun_cmd, e);
            show_error_dialog(&app, &msg);
            return Err(msg);
        }
    };

    let timeout = Duration::from_secs(30);
    let start = Instant::now();

    let status = loop {
        match child.try_wait() {
            Err(e) => {
                let _ = child.kill();
                let _ = fs::remove_file(&temp_html);
                let msg = format!("Failed to poll process: {}", e);
                show_error_dialog(&app, &msg);
                return Err(msg);
            }
            Ok(Some(s)) => break s,
            Ok(None) => {
                if start.elapsed() >= timeout {
                    let _ = child.kill();
                    let _ = child.wait();
                    let _ = fs::remove_file(&temp_html);
                    let msg = "PDF export timed out (30 s)".to_string();
                    show_error_dialog(&app, &msg);
                    return Err(msg);
                }
                thread::sleep(Duration::from_millis(100));
            }
        }
    };

    let _ = fs::remove_file(&temp_html);

    if !status.success() {
        let mut stderr_str = String::new();
        if let Some(mut stderr) = child.stderr.take() {
            let _ = stderr.read_to_string(&mut stderr_str);
        }
        eprintln!("[export_pdf] child stderr: {}", stderr_str);
        let msg = format!("PDF export failed (exit {:?}):\n{}", status.code(), stderr_str);
        show_error_dialog(&app, &msg);
        return Err(msg);
    }

    eprintln!("[export_pdf] success -> {}", pdf_path);
    Ok(Some(pdf_path))
}

// --- run_file ---

fn enriched_path() -> String {
    let current = std::env::var("PATH").unwrap_or_default();
    let profile = std::env::var("USERPROFILE").unwrap_or_default();
    let extra = [
        format!("{}\\scoop\\shims", profile),
        format!("{}\\scoop\\apps\\mingw\\current\\bin", profile),
        format!("{}\\.cargo\\bin", profile),
        "C:\\Program Files\\nodejs".to_string(),
        format!("{}\\.bun\\bin", profile),
    ];
    let mut parts = vec![current];
    parts.extend(extra);
    parts.join(";")
}

fn find_executable(candidates: &[&str]) -> Option<String> {
    let path_env = enriched_path();
    for &name in candidates {
        let ok = std::process::Command::new(name)
            .arg("--version")
            .env("PATH", &path_env)
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if ok {
            return Some(name.to_string());
        }
    }
    None
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RunOutput {
    pub stdout: String,
    pub stderr: String,
    pub exit_code: i32,
    pub command_run: String,
}

#[tauri::command]
pub fn run_file(path: String, custom_command: Option<String>) -> Result<RunOutput, String> {
    let file_path = Path::new(&path);
    if !file_path.exists() {
        return Err(format!("File does not exist: {}", path));
    }

    let ext = file_path.extension().and_then(|e| e.to_str()).unwrap_or("");
    let dir = file_path.parent().ok_or("Cannot determine file directory")?;

    let file_no_ext = file_path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("output");

    let path_env = enriched_path();

    // User-defined command override: expand $FILE / $FILE_NO_EXT, run via cmd /c
    if let Some(cmd_template) = custom_command {
        let path_no_ext = file_path.with_extension("").to_string_lossy().into_owned();
        let expanded = cmd_template
            .replace("$FILE", &path)
            .replace("$FILE_NO_EXT", &path_no_ext);
        let result = std::process::Command::new("cmd")
            .args(["/c", &expanded])
            .env("PATH", &path_env)
            .current_dir(dir)
            .output()
            .map_err(|e| format!("Failed to run command: {}", e))?;
        return Ok(RunOutput {
            stdout: String::from_utf8_lossy(&result.stdout).to_string(),
            stderr: String::from_utf8_lossy(&result.stderr).to_string(),
            exit_code: result.status.code().unwrap_or(-1),
            command_run: expanded,
        });
    }

    let (command_run, result) = match ext {
        "py" => {
            let runner = find_executable(&["uv", "python3", "python"])
                .ok_or("Python runner not found. Install uv (recommended) or Python.")?;
            let (cmd, out) = if runner == "uv" {
                let c = format!("uv run \"{}\"", path);
                let o = std::process::Command::new("uv")
                    .args(["run", &path])
                    .env("PATH", &path_env)
                    .output()
                    .map_err(|e| format!("Failed to run uv: {}", e))?;
                (c, o)
            } else {
                let c = format!("{} \"{}\"", runner, path);
                let o = std::process::Command::new(&runner)
                    .arg(&path)
                    .env("PATH", &path_env)
                    .output()
                    .map_err(|e| format!("Failed to run {}: {}", runner, e))?;
                (c, o)
            };
            (cmd, out)
        }
        "js" | "ts" => {
            let cmd = format!("bun \"{}\"", path);
            let out = std::process::Command::new("bun")
                .arg(&path)
                .env("PATH", &path_env)
                .output()
                .map_err(|e| format!("Failed to run bun: {}", e))?;
            (cmd, out)
        }
        "rs" => {
            let cargo_toml = dir.join("Cargo.toml");
            if cargo_toml.exists() {
                let cmd = format!("cargo run --manifest-path \"{}\"", cargo_toml.display());
                let out = std::process::Command::new("cargo")
                    .args(["run", "--manifest-path", &cargo_toml.to_string_lossy()])
                    .env("PATH", &path_env)
                    .output()
                    .map_err(|e| format!("Failed to run cargo: {}", e))?;
                (cmd, out)
            } else {
                find_executable(&["rustc"])
                    .ok_or("Rust compiler not found. Install Rust from rustup.rs")?;

                let exe_path = dir.join(format!("{}.exe", file_no_ext));
                let compile_cmd = format!("rustc \"{}\" -o \"{}\"", path, exe_path.display());

                let compile_out = std::process::Command::new("rustc")
                    .arg(&path)
                    .arg("-o").arg(&exe_path)
                    .env("PATH", &path_env)
                    .output()
                    .map_err(|e| format!("Failed to run rustc: {}", e))?;

                if !compile_out.status.success() {
                    return Ok(RunOutput {
                        stdout: String::from_utf8_lossy(&compile_out.stdout).to_string(),
                        stderr: String::from_utf8_lossy(&compile_out.stderr).to_string(),
                        exit_code: compile_out.status.code().unwrap_or(-1),
                        command_run: compile_cmd,
                    });
                }

                let run_out = std::process::Command::new(&exe_path)
                    .env("PATH", &path_env)
                    .output()
                    .map_err(|e| {
                        let _ = fs::remove_file(&exe_path);
                        format!("Failed to run compiled binary: {}", e)
                    })?;

                let _ = fs::remove_file(&exe_path);

                (format!("rustc \"{}\" -o \"{}\" && run", path, exe_path.display()), run_out)
            }
        }
        "cpp" => {
            let exe_path = dir.join(format!("{}.exe", file_no_ext));
            let compile_cmd = format!("g++ \"{}\" -o \"{}\"", path, exe_path.display());

            let compile_out = std::process::Command::new("g++")
                .arg(&path)
                .arg("-o").arg(&exe_path)
                .args(["-static-libgcc", "-static-libstdc++"])
                .env("PATH", &path_env)
                .output()
                .map_err(|e| format!("Failed to run g++: {}", e))?;

            if !compile_out.status.success() {
                return Ok(RunOutput {
                    stdout: String::from_utf8_lossy(&compile_out.stdout).to_string(),
                    stderr: String::from_utf8_lossy(&compile_out.stderr).to_string(),
                    exit_code: compile_out.status.code().unwrap_or(-1),
                    command_run: compile_cmd,
                });
            }

            let run_out = std::process::Command::new(&exe_path)
                .env("PATH", &path_env)
                .output()
                .map_err(|e| {
                    let _ = fs::remove_file(&exe_path);
                    format!("Failed to run compiled binary: {}", e)
                })?;

            let _ = fs::remove_file(&exe_path);
            (format!("g++ \"{}\" -o \"{}\" && run", path, exe_path.display()), run_out)
        }
        "c" => {
            let exe_path = dir.join(format!("{}.exe", file_no_ext));
            let compile_cmd = format!("gcc \"{}\" -o \"{}\"", path, exe_path.display());

            let compile_out = std::process::Command::new("gcc")
                .arg(&path)
                .arg("-o").arg(&exe_path)
                .arg("-static-libgcc")
                .env("PATH", &path_env)
                .output()
                .map_err(|e| format!("Failed to run gcc: {}", e))?;

            if !compile_out.status.success() {
                return Ok(RunOutput {
                    stdout: String::from_utf8_lossy(&compile_out.stdout).to_string(),
                    stderr: String::from_utf8_lossy(&compile_out.stderr).to_string(),
                    exit_code: compile_out.status.code().unwrap_or(-1),
                    command_run: compile_cmd,
                });
            }

            let run_out = std::process::Command::new(&exe_path)
                .env("PATH", &path_env)
                .output()
                .map_err(|e| {
                    let _ = fs::remove_file(&exe_path);
                    format!("Failed to run compiled binary: {}", e)
                })?;

            let _ = fs::remove_file(&exe_path);
            (format!("gcc \"{}\" -o \"{}\" && run", path, exe_path.display()), run_out)
        }
        "ps1" => {
            let cmd = format!("powershell -ExecutionPolicy Bypass -File \"{}\"", path);
            let out = std::process::Command::new("powershell")
                .args(["-ExecutionPolicy", "Bypass", "-File", &path])
                .env("PATH", &path_env)
                .output()
                .map_err(|e| format!("Failed to run PowerShell: {}", e))?;
            (cmd, out)
        }
        "bat" => {
            let cmd = format!("cmd /c call \"{}\"", path);
            let out = std::process::Command::new("cmd")
                .args(["/c", "call", &path])
                .env("PATH", &path_env)
                .output()
                .map_err(|e| format!("Failed to run batch file: {}", e))?;
            (cmd, out)
        }
        "html" => {
            let _ = std::process::Command::new("rundll32")
                .args(["url.dll,FileProtocolHandler", &path])
                .spawn();
            return Ok(RunOutput {
                stdout: "Opening in default browser...\n".to_string(),
                stderr: String::new(),
                exit_code: 0,
                command_run: format!("rundll32 url.dll,FileProtocolHandler \"{}\"", path),
            });
        }
        _ => return Err(format!("No runner configured for .{} files", ext)),
    };

    Ok(RunOutput {
        stdout: String::from_utf8_lossy(&result.stdout).to_string(),
        stderr: String::from_utf8_lossy(&result.stderr).to_string(),
        exit_code: result.status.code().unwrap_or(-1),
        command_run,
    })
}

// --- file management ---

#[tauri::command]
pub fn create_file(path: String) -> Result<(), String> {
    let p = Path::new(&path);
    if p.exists() {
        return Err(format!("Already exists: {}", path));
    }
    let parent = p.parent().ok_or("Invalid path: no parent directory")?;
    if !parent.exists() {
        return Err(format!("Parent directory does not exist: {}", parent.display()));
    }
    fs::write(p, "").map_err(|e| format!("Failed to create file: {}", e))
}

#[tauri::command]
pub fn create_folder(path: String) -> Result<(), String> {
    let p = Path::new(&path);
    if p.exists() {
        return Err(format!("Already exists: {}", path));
    }
    fs::create_dir_all(p).map_err(|e| format!("Failed to create folder: {}", e))
}

#[tauri::command]
pub fn rename_path(old_path: String, new_path: String) -> Result<(), String> {
    let old = Path::new(&old_path);
    let new = Path::new(&new_path);
    if !old.exists() {
        return Err(format!("Does not exist: {}", old_path));
    }
    if new.exists() {
        return Err(format!("Target already exists: {}", new_path));
    }
    fs::rename(old, new).map_err(|e| format!("Failed to rename: {}", e))
}

#[tauri::command]
pub fn delete_path(path: String) -> Result<(), String> {
    let p = Path::new(&path);
    if !p.exists() {
        return Err(format!("Does not exist: {}", path));
    }
    if p.is_dir() {
        fs::remove_dir_all(p).map_err(|e| format!("Failed to delete folder: {}", e))
    } else {
        fs::remove_file(p).map_err(|e| format!("Failed to delete file: {}", e))
    }
}

#[tauri::command]
pub fn open_in_explorer(path: String, is_dir: bool) -> Result<(), String> {
    let arg = if is_dir {
        path.clone()
    } else {
        format!("/select,{}", path)
    };
    std::process::Command::new("explorer")
        .arg(&arg)
        .spawn()
        .map_err(|e| format!("Failed to open Explorer: {}", e))?;
    Ok(())
}

// --- force_exit ---

#[tauri::command]
pub fn force_exit(window: tauri::Window) {
    EXIT_CONFIRMED.store(true, Ordering::Relaxed);
    let _ = window.close();
    // Actual process exit happens in the Destroyed handler in lib.rs
    // after WRY calls ICoreWebView2Controller::Close() and Chrome_WidgetWin_0
    // windows are torn down through the normal WM_DESTROY path.
}

// --- settings ---

fn settings_path(app: &AppHandle) -> Result<PathBuf, String> {
    let data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Cannot resolve app data dir: {}", e))?;
    Ok(data_dir.join(SETTINGS_FILE))
}

#[tauri::command]
pub fn load_settings(app: AppHandle) -> Result<AppSettings, String> {
    let path = settings_path(&app)?;
    if !path.exists() {
        return Ok(AppSettings::default());
    }
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read settings: {}", e))?;
    serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse settings: {}", e))
}

#[tauri::command]
pub fn save_settings(app: AppHandle, settings: AppSettings) -> Result<(), String> {
    let path = settings_path(&app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create app data dir: {}", e))?;
    }
    let content = serde_json::to_string_pretty(&settings)
        .map_err(|e| format!("Failed to serialize settings: {}", e))?;
    fs::write(&path, content).map_err(|e| format!("Failed to write settings: {}", e))
}

// --- runner config ---

fn runners_path(app: &AppHandle) -> Result<PathBuf, String> {
    let data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Cannot resolve app data dir: {}", e))?;
    Ok(data_dir.join(RUNNERS_FILE))
}

#[tauri::command]
pub fn load_runner_config(app: AppHandle) -> Result<Vec<RunnerEntry>, String> {
    let path = runners_path(&app)?;
    if !path.exists() {
        return Ok(Vec::new());
    }
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read runner config: {}", e))?;
    serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse runner config: {}", e))
}

#[tauri::command]
pub fn save_runner_config(app: AppHandle, runners: Vec<RunnerEntry>) -> Result<(), String> {
    let path = runners_path(&app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create app data dir: {}", e))?;
    }
    let content = serde_json::to_string_pretty(&runners)
        .map_err(|e| format!("Failed to serialize runner config: {}", e))?;
    fs::write(&path, content).map_err(|e| format!("Failed to write runner config: {}", e))
}

// --- vault: wikilinks and backlinks ---

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct WikilinkTarget {
    pub name: String,
    pub path: String,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct BacklinkResult {
    pub file_path: String,
    pub file_name: String,
    pub line_number: usize,
    pub line_content: String,
}

#[tauri::command]
pub fn get_wikilink_targets(folder_path: String) -> Result<Vec<WikilinkTarget>, String> {
    let mut targets = Vec::new();
    collect_md_files(Path::new(&folder_path), &mut targets);
    targets.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(targets)
}

fn collect_md_files(dir: &Path, targets: &mut Vec<WikilinkTarget>) {
    let entries = match fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return,
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let name = match path.file_name().and_then(|n| n.to_str()) {
            Some(n) => n.to_string(),
            None => continue,
        };
        if name.starts_with('.') { continue; }
        if path.is_dir() {
            if SKIP_SEARCH_DIRS.contains(&name.as_str()) { continue; }
            collect_md_files(&path, targets);
        } else if path.is_file() {
            let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("");
            if ext == "md" {
                let stem = path.file_stem().and_then(|s| s.to_str()).unwrap_or("").to_string();
                targets.push(WikilinkTarget {
                    name: stem,
                    path: path.to_string_lossy().to_string(),
                });
            }
        }
    }
}

#[tauri::command]
pub fn get_backlinks(folder_path: String, file_path: String) -> Result<Vec<BacklinkResult>, String> {
    let target_stem = Path::new(&file_path)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_string();

    if target_stem.is_empty() {
        return Ok(Vec::new());
    }

    let pattern = format!("[[{}]]", target_stem);
    let mut results = Vec::new();
    scan_for_backlinks(Path::new(&folder_path), &file_path, &pattern, &mut results);
    Ok(results)
}

fn scan_for_backlinks(
    dir: &Path,
    exclude_path: &str,
    pattern: &str,
    results: &mut Vec<BacklinkResult>,
) {
    let entries = match fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return,
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let name = match path.file_name().and_then(|n| n.to_str()) {
            Some(n) => n.to_string(),
            None => continue,
        };
        if name.starts_with('.') { continue; }
        if path.is_dir() {
            if SKIP_SEARCH_DIRS.contains(&name.as_str()) { continue; }
            scan_for_backlinks(&path, exclude_path, pattern, results);
        } else if path.is_file() {
            let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("");
            if ext != "md" { continue; }
            let path_str = path.to_string_lossy().to_string();
            if path_str == exclude_path { continue; }
            let content = match fs::read_to_string(&path) {
                Ok(c) => c,
                Err(_) => continue,
            };
            for (idx, line) in content.lines().enumerate() {
                if line.contains(pattern) {
                    results.push(BacklinkResult {
                        file_path: path_str.clone(),
                        file_name: name.clone(),
                        line_number: idx + 1,
                        line_content: line.to_string(),
                    });
                }
            }
        }
    }
}

// --- search_in_folder ---

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct SearchMatch {
    pub file_path: String,
    pub line_number: usize,
    pub line_content: String,
    pub match_start: usize,
    pub match_end: usize,
}

#[tauri::command]
pub fn search_in_folder(
    folder_path: String,
    query: String,
    case_sensitive: bool,
    use_regex: bool,
) -> Result<Vec<SearchMatch>, String> {
    if query.is_empty() {
        return Ok(Vec::new());
    }
    let mut results = Vec::new();
    walk_and_search(Path::new(&folder_path), &query, case_sensitive, use_regex, &mut results)?;
    Ok(results)
}

fn walk_and_search(
    dir: &Path,
    query: &str,
    case_sensitive: bool,
    use_regex: bool,
    results: &mut Vec<SearchMatch>,
) -> Result<(), String> {
    let entries = match fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return Ok(()),
    };

    for entry in entries.flatten() {
        let path = entry.path();
        let name = match path.file_name().and_then(|n| n.to_str()) {
            Some(n) => n.to_string(),
            None => continue,
        };

        if name.starts_with('.') { continue; }

        if path.is_dir() {
            if SKIP_SEARCH_DIRS.contains(&name.as_str()) { continue; }
            walk_and_search(&path, query, case_sensitive, use_regex, results)?;
        } else if path.is_file() {
            let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("");
            if !SUPPORTED_EXTENSIONS.contains(&ext) { continue; }
            search_file_content(&path, query, case_sensitive, use_regex, results)?;
        }
    }
    Ok(())
}

fn search_file_content(
    path: &Path,
    query: &str,
    case_sensitive: bool,
    use_regex: bool,
    results: &mut Vec<SearchMatch>,
) -> Result<(), String> {
    let content = match fs::read_to_string(path) {
        Ok(c) => c,
        Err(_) => return Ok(()),
    };

    let path_str = path.to_string_lossy().to_string();

    if use_regex {
        let re = regex::RegexBuilder::new(query)
            .case_insensitive(!case_sensitive)
            .build()
            .map_err(|e| format!("Invalid regex: {}", e))?;

        for (idx, line) in content.lines().enumerate() {
            for m in re.find_iter(line) {
                let char_start = line[..m.start()].chars().count();
                let char_end = char_start + line[m.start()..m.end()].chars().count();
                results.push(SearchMatch {
                    file_path: path_str.clone(),
                    line_number: idx + 1,
                    line_content: line.to_string(),
                    match_start: char_start,
                    match_end: char_end,
                });
            }
        }
    } else {
        let query_cmp = if case_sensitive { query.to_string() } else { query.to_lowercase() };

        for (idx, line) in content.lines().enumerate() {
            let line_cmp = if case_sensitive { line.to_string() } else { line.to_lowercase() };
            let mut start = 0;
            while start < line_cmp.len() {
                match line_cmp[start..].find(&query_cmp) {
                    None => break,
                    Some(pos) => {
                        let byte_start = start + pos;
                        let char_start = line[..byte_start].chars().count();
                        let char_end = char_start + query.chars().count();
                        results.push(SearchMatch {
                            file_path: path_str.clone(),
                            line_number: idx + 1,
                            line_content: line.to_string(),
                            match_start: char_start,
                            match_end: char_end,
                        });
                        start = byte_start + query_cmp.len();
                    }
                }
            }
        }
    }
    Ok(())
}

use serde::Serialize;
use std::sync::Mutex;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, WebviewWindow, WindowEvent,
};

struct SottoState {
    shield_enabled: Mutex<bool>,
    click_through: Mutex<bool>,
    always_on_top: Mutex<bool>,
    skip_taskbar: Mutex<bool>,
    hide_alt_tab: Mutex<bool>,
    run_in_background: Mutex<bool>,
    expanded: Mutex<bool>,
}

#[derive(Serialize, Clone)]
struct ProtectionStatus {
    supported: bool,
    enabled: bool,
    mode: String,
    platform: String,
    detail: String,
}

#[cfg(target_os = "windows")]
mod win_native {
    use core::ffi::c_void;
    use core::ptr::null_mut;
    use raw_window_handle::{HasWindowHandle, RawWindowHandle};
    use tauri::WebviewWindow;

    pub const WDA_NONE: u32 = 0x0000_0000;
    pub const WDA_MONITOR: u32 = 0x0000_0001;
    pub const WDA_EXCLUDEFROMCAPTURE: u32 = 0x0000_0011;

    const GWL_EXSTYLE: i32 = -20;
    const WS_EX_TOOLWINDOW: isize = 0x0000_0080;
    const WS_EX_APPWINDOW: isize = 0x0004_0000;

    const SWP_NOSIZE: u32 = 0x0001;
    const SWP_NOMOVE: u32 = 0x0002;
    const SWP_NOZORDER: u32 = 0x0004;
    const SWP_NOACTIVATE: u32 = 0x0010;
    const SWP_FRAMECHANGED: u32 = 0x0020;

    const SW_SHOWNORMAL: i32 = 1;

    #[link(name = "user32")]
    extern "system" {
        fn SetWindowDisplayAffinity(hwnd: *mut c_void, dw_affinity: u32) -> i32;
        fn GetWindowDisplayAffinity(hwnd: *mut c_void, pdw_affinity: *mut u32) -> i32;
        fn SetWindowPos(
            hwnd: *mut c_void,
            hwnd_insert_after: *mut c_void,
            x: i32,
            y: i32,
            cx: i32,
            cy: i32,
            u_flags: u32,
        ) -> i32;
        #[cfg(target_pointer_width = "64")]
        fn GetWindowLongPtrW(hwnd: *mut c_void, n_index: i32) -> isize;
        #[cfg(target_pointer_width = "64")]
        fn SetWindowLongPtrW(hwnd: *mut c_void, n_index: i32, dw_new_long: isize) -> isize;
        #[cfg(target_pointer_width = "32")]
        fn GetWindowLongW(hwnd: *mut c_void, n_index: i32) -> i32;
        #[cfg(target_pointer_width = "32")]
        fn SetWindowLongW(hwnd: *mut c_void, n_index: i32, dw_new_long: i32) -> i32;
    }

    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(
            hwnd: *mut c_void,
            lp_operation: *const u16,
            lp_file: *const u16,
            lp_parameters: *const u16,
            lp_directory: *const u16,
            n_show_cmd: i32,
        ) -> isize;
    }

    fn get_hwnd(window: &WebviewWindow) -> Option<*mut c_void> {
        let handle = window.window_handle().ok()?;
        match handle.as_raw() {
            RawWindowHandle::Win32(win32) => Some(win32.hwnd.get() as *mut c_void),
            _ => None,
        }
    }

    unsafe fn get_ex_style(hwnd: *mut c_void) -> isize {
        #[cfg(target_pointer_width = "64")]
        {
            GetWindowLongPtrW(hwnd, GWL_EXSTYLE)
        }
        #[cfg(target_pointer_width = "32")]
        {
            GetWindowLongW(hwnd, GWL_EXSTYLE) as isize
        }
    }

    unsafe fn set_ex_style(hwnd: *mut c_void, val: isize) {
        #[cfg(target_pointer_width = "64")]
        {
            let _ = SetWindowLongPtrW(hwnd, GWL_EXSTYLE, val);
        }
        #[cfg(target_pointer_width = "32")]
        {
            let _ = SetWindowLongW(hwnd, GWL_EXSTYLE, val as i32);
        }
    }

    pub fn set_tool_window(window: &WebviewWindow, hide_alt_tab: bool) -> bool {
        let Some(hwnd) = get_hwnd(window) else {
            return false;
        };
        unsafe {
            let cur = get_ex_style(hwnd);
            let next = if hide_alt_tab {
                (cur | WS_EX_TOOLWINDOW) & !WS_EX_APPWINDOW
            } else {
                (cur & !WS_EX_TOOLWINDOW) | WS_EX_APPWINDOW
            };
            if next != cur {
                set_ex_style(hwnd, next);
                let _ = SetWindowPos(
                    hwnd,
                    null_mut(),
                    0,
                    0,
                    0,
                    0,
                    SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED,
                );
            }
        }
        true
    }

    pub fn apply_affinity(window: &WebviewWindow, enabled: bool) -> (bool, String, String) {
        let _ = window.set_content_protected(enabled);
        let Some(hwnd) = get_hwnd(window) else {
            return (
                false,
                "UNKNOWN".to_string(),
                "Could not resolve Win32 window handle.".to_string(),
            );
        };

        unsafe {
            if !enabled {
                let ok = SetWindowDisplayAffinity(hwnd, WDA_NONE) != 0;
                return (
                    ok,
                    "WDA_NONE".to_string(),
                    "Paused; window is visible to screen capture.".to_string(),
                );
            }

            if SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE) != 0 {
                return (
                    true,
                    "WDA_EXCLUDEFROMCAPTURE".to_string(),
                    "Excluded from compatible DWM screen-capture APIs.".to_string(),
                );
            }

            if SetWindowDisplayAffinity(hwnd, WDA_MONITOR) != 0 {
                return (
                    true,
                    "WDA_MONITOR".to_string(),
                    "Fallback active: blank box in capture on older Windows builds.".to_string(),
                );
            }
        }

        (
            false,
            "FAILED".to_string(),
            "OS refused display affinity change on this window.".to_string(),
        )
    }

    pub fn query_affinity(window: &WebviewWindow) -> (bool, bool, String, String) {
        let Some(hwnd) = get_hwnd(window) else {
            return (false, false, "UNKNOWN".into(), "No Win32 handle.".into());
        };
        let mut current: u32 = 0;
        let ok = unsafe { GetWindowDisplayAffinity(hwnd, &mut current) != 0 };
        if !ok {
            return (false, false, "UNKNOWN".into(), "GetWindowDisplayAffinity failed.".into());
        }
        match current {
            WDA_EXCLUDEFROMCAPTURE => (
                true,
                true,
                "WDA_EXCLUDEFROMCAPTURE".into(),
                "Excluded from compatible DWM screen-capture APIs.".into(),
            ),
            WDA_MONITOR => (
                true,
                true,
                "WDA_MONITOR".into(),
                "Monitor-only affinity (blank box in older capture paths).".into(),
            ),
            _ => (
                true,
                false,
                "WDA_NONE".into(),
                "Paused; window is visible to screen capture.".into(),
            ),
        }
    }

    pub fn open_url_safe(url: &str) -> Result<(), String> {
        let op: Vec<u16> = "open\0".encode_utf16().collect();
        let target: Vec<u16> = url.encode_utf16().chain(std::iter::once(0)).collect();
        let res = unsafe {
            ShellExecuteW(
                null_mut(),
                op.as_ptr(),
                target.as_ptr(),
                core::ptr::null(),
                core::ptr::null(),
                SW_SHOWNORMAL,
            )
        };
        if res > 32 {
            Ok(())
        } else {
            Err(format!("Windows ShellExecute failed with code {res}."))
        }
    }
}

fn is_allowed_call_url(raw: &str) -> bool {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.len() > 2048 {
        return false;
    }
    if trimmed.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return false;
    }
    let lower = trimmed.to_ascii_lowercase();
    const ALLOWED_SCHEMES: &[&str] = &[
        "https://",
        "http://",
        "discord://",
        "zoommtg://",
        "zoomus://",
        "msteams://",
        "slack://",
    ];
    ALLOWED_SCHEMES.iter().any(|prefix| lower.starts_with(prefix))
}

fn apply_protection_internal(window: &WebviewWindow, enabled: bool) -> ProtectionStatus {
    #[cfg(target_os = "windows")]
    {
        let (ok, mode, detail) = win_native::apply_affinity(window, enabled);
        return ProtectionStatus {
            supported: true,
            enabled: ok && enabled,
            mode,
            platform: "windows".to_string(),
            detail,
        };
    }

    #[cfg(target_os = "macos")]
    {
        let ok = window.set_content_protected(enabled).is_ok();
        let mode = if enabled {
            "NSWindowSharingNone"
        } else {
            "NSWindowSharingReadOnly"
        };
        return ProtectionStatus {
            supported: true,
            enabled: ok && enabled,
            mode: mode.to_string(),
            platform: "macos".to_string(),
            detail: if enabled {
                "Sharing flag set to none (varies by macOS ScreenCaptureKit client).".to_string()
            } else {
                "Capture protection paused.".to_string()
            },
        };
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let _ = window.set_content_protected(enabled);
        ProtectionStatus {
            supported: false,
            enabled: false,
            mode: "UNSUPPORTED".to_string(),
            platform: std::env::consts::OS.to_string(),
            detail: "Linux X11/Wayland lack a standard OS capture-exclusion flag.".to_string(),
        }
    }
}

fn reapply_silent(window: &WebviewWindow, state: &SottoState) {
    let enabled = *state.shield_enabled.lock().unwrap();
    if enabled {
        let _ = apply_protection_internal(window, true);
    }
    #[cfg(target_os = "windows")]
    {
        let hide_alt_tab = *state.hide_alt_tab.lock().unwrap();
        let _ = win_native::set_tool_window(window, hide_alt_tab);
    }
}

fn reapply_and_emit(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let state = app.state::<SottoState>();
        let enabled = *state.shield_enabled.lock().unwrap();
        let status = apply_protection_internal(&window, enabled);
        #[cfg(target_os = "windows")]
        {
            let hide_alt_tab = *state.hide_alt_tab.lock().unwrap();
            let _ = win_native::set_tool_window(&window, hide_alt_tab);
        }
        let _ = app.emit("sotto://shield-changed", status);
    }
}

fn position_top_right_safe(window: &WebviewWindow) {
    if let Ok(Some(monitor)) = window.current_monitor() {
        let scale = monitor.scale_factor();
        let mon_pos = monitor.position();
        let mon_size = monitor.size();
        let win_w = 236.0;
        let x = (mon_pos.x as f64 / scale) + (mon_size.width as f64 / scale) - win_w - 24.0;
        let y = (mon_pos.y as f64 / scale) + 28.0;
        let _ = window.set_position(LogicalPosition::new(x.max(8.0), y.max(8.0)));
    }
}

fn clamp_window_to_monitor(window: &WebviewWindow, target_w: f64, target_h: f64) {
    if let (Ok(pos), Ok(Some(monitor))) = (window.outer_position(), window.current_monitor()) {
        let scale = monitor.scale_factor();
        let mx = monitor.position().x as f64 / scale;
        let my = monitor.position().y as f64 / scale;
        let mw = monitor.size().width as f64 / scale;
        let mh = monitor.size().height as f64 / scale;

        let cur_x = pos.x as f64 / scale;
        let cur_y = pos.y as f64 / scale;

        let margin = 12.0;
        let next_x = cur_x.min(mx + mw - target_w - margin).max(mx + margin);
        let next_y = cur_y.min(my + mh - target_h - margin).max(my + margin);

        let _ = window.set_position(LogicalPosition::new(next_x, next_y));
    }
}

#[tauri::command]
fn set_capture_protection(
    window: WebviewWindow,
    state: tauri::State<'_, SottoState>,
    enabled: bool,
) -> ProtectionStatus {
    *state.shield_enabled.lock().unwrap() = enabled;
    let status = apply_protection_internal(&window, enabled);
    let _ = window.emit("sotto://shield-changed", status.clone());
    status
}

#[tauri::command]
fn get_capture_protection_status(
    window: WebviewWindow,
    state: tauri::State<'_, SottoState>,
) -> ProtectionStatus {
    #[cfg(target_os = "windows")]
    {
        let (supported, active, mode, detail) = win_native::query_affinity(&window);
        if supported {
            *state.shield_enabled.lock().unwrap() = active;
        }
        return ProtectionStatus {
            supported,
            enabled: active,
            mode,
            platform: "windows".to_string(),
            detail,
        };
    }

    #[cfg(target_os = "macos")]
    {
        let enabled = *state.shield_enabled.lock().unwrap();
        return ProtectionStatus {
            supported: true,
            enabled,
            mode: if enabled {
                "NSWindowSharingNone".into()
            } else {
                "NSWindowSharingReadOnly".into()
            },
            platform: "macos".to_string(),
            detail: "macOS window sharing policy state.".into(),
        };
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let _ = (window, state);
        ProtectionStatus {
            supported: false,
            enabled: false,
            mode: "UNSUPPORTED".into(),
            platform: std::env::consts::OS.to_string(),
            detail: "Capture exclusion flag is unavailable on this OS.".into(),
        }
    }
}

#[tauri::command]
fn set_click_through(
    window: WebviewWindow,
    state: tauri::State<'_, SottoState>,
    enabled: bool,
) -> Result<bool, String> {
    window
        .set_ignore_cursor_events(enabled)
        .map_err(|e| e.to_string())?;
    *state.click_through.lock().unwrap() = enabled;
    let _ = window.emit("sotto://clickthrough-changed", enabled);
    Ok(enabled)
}

#[tauri::command]
fn set_always_on_top_flag(
    window: WebviewWindow,
    state: tauri::State<'_, SottoState>,
    enabled: bool,
) -> Result<bool, String> {
    window
        .set_always_on_top(enabled)
        .map_err(|e| e.to_string())?;
    *state.always_on_top.lock().unwrap() = enabled;
    Ok(enabled)
}

#[tauri::command]
fn set_skip_taskbar_flag(
    window: WebviewWindow,
    state: tauri::State<'_, SottoState>,
    enabled: bool,
) -> Result<bool, String> {
    window
        .set_skip_taskbar(enabled)
        .map_err(|e| e.to_string())?;
    *state.skip_taskbar.lock().unwrap() = enabled;
    Ok(enabled)
}

#[tauri::command]
fn set_hide_alt_tab(
    window: WebviewWindow,
    state: tauri::State<'_, SottoState>,
    enabled: bool,
) -> Result<bool, String> {
    *state.hide_alt_tab.lock().unwrap() = enabled;
    #[cfg(target_os = "windows")]
    {
        if !win_native::set_tool_window(&window, enabled) {
            return Err("Could not update window extended style.".into());
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = window;
    }
    Ok(enabled)
}

#[tauri::command]
fn set_run_in_background(
    state: tauri::State<'_, SottoState>,
    enabled: bool,
) -> bool {
    *state.run_in_background.lock().unwrap() = enabled;
    enabled
}

#[tauri::command]
fn set_window_mode(
    window: WebviewWindow,
    state: tauri::State<'_, SottoState>,
    expanded: bool,
    width: f64,
    height: f64,
) -> Result<(), String> {
    let w = width.clamp(148.0, 560.0);
    let h = height.clamp(54.0, 760.0);
    *state.expanded.lock().unwrap() = expanded;

    // Anchor right edge smoothly when toggling between compact pill and full panel.
    if let (Ok(pos), Ok(cur_size), Ok(Some(monitor))) = (
        window.outer_position(),
        window.outer_size(),
        window.current_monitor(),
    ) {
        let scale = monitor.scale_factor();
        let right_edge = (pos.x as f64 + cur_size.width as f64) / scale;
        let top_edge = pos.y as f64 / scale;
        let mx = monitor.position().x as f64 / scale;
        let my = monitor.position().y as f64 / scale;
        let mw = monitor.size().width as f64 / scale;
        let mh = monitor.size().height as f64 / scale;

        let new_x = (right_edge - w).max(mx + 12.0).min(mx + mw - w - 12.0);
        let new_y = top_edge.max(my + 12.0).min(my + mh - h - 12.0);

        window
            .set_size(LogicalSize::new(w, h))
            .map_err(|e| e.to_string())?;
        let _ = window.set_position(LogicalPosition::new(new_x, new_y));
    } else {
        window
            .set_size(LogicalSize::new(w, h))
            .map_err(|e| e.to_string())?;
        clamp_window_to_monitor(&window, w, h);
    }

    reapply_silent(&window, &state);
    Ok(())
}

#[tauri::command]
fn reset_window_position(window: WebviewWindow) -> Result<(), String> {
    position_top_right_safe(&window);
    Ok(())
}

#[tauri::command]
fn open_call_url(url: String) -> Result<(), String> {
    let trimmed = url.trim();
    if !is_allowed_call_url(trimmed) {
        return Err("Unsupported URL scheme. Use https://, http://, discord://, zoommtg://, msteams://, or slack://.".into());
    }

    #[cfg(target_os = "windows")]
    {
        return win_native::open_url_safe(trimmed);
    }

    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| e.to_string())?;
        return Ok(());
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        std::process::Command::new("xdg-open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }
}

fn toggle_visibility(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let is_visible = window.is_visible().unwrap_or(true);
        if is_visible {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
            reapply_and_emit(app);
        }
    }
}

fn toggle_shield_from_system(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let state = app.state::<SottoState>();
        let next = {
            let mut guard = state.shield_enabled.lock().unwrap();
            *guard = !*guard;
            *guard
        };
        let status = apply_protection_internal(&window, next);
        let _ = app.emit("sotto://shield-changed", status);
    }
}

fn toggle_click_through_from_system(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let state = app.state::<SottoState>();
        let next = {
            let mut guard = state.click_through.lock().unwrap();
            *guard = !*guard;
            *guard
        };
        let _ = window.set_ignore_cursor_events(next);
        let _ = app.emit("sotto://clickthrough-changed", next);
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(SottoState {
            shield_enabled: Mutex::new(true),
            click_through: Mutex::new(false),
            always_on_top: Mutex::new(true),
            skip_taskbar: Mutex::new(true),
            hide_alt_tab: Mutex::new(true),
            run_in_background: Mutex::new(true),
            expanded: Mutex::new(false),
        })
        .on_window_event(|window, event| match event {
            WindowEvent::CloseRequested { api, .. } => {
                let bg = *window.state::<SottoState>().run_in_background.lock().unwrap();
                if bg {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
            WindowEvent::Focused(true) | WindowEvent::ScaleFactorChanged { .. } | WindowEvent::Resized(_) => {
                if let Some(ww) = window.app_handle().get_webview_window(window.label()) {
                    let state = window.state::<SottoState>();
                    reapply_silent(&ww, &state);
                }
            }
            _ => {}
        })
        .invoke_handler(tauri::generate_handler![
            set_capture_protection,
            get_capture_protection_status,
            set_click_through,
            set_always_on_top_flag,
            set_skip_taskbar_flag,
            set_hide_alt_tab,
            set_run_in_background,
            set_window_mode,
            reset_window_position,
            open_call_url,
        ])
        .setup(|app| {
            #[cfg(desktop)]
            let app_handle = app.handle().clone();

            if let Some(window) = app.get_webview_window("main") {
                position_top_right_safe(&window);
                let _ = apply_protection_internal(&window, true);
                let _ = window.set_always_on_top(true);
                let _ = window.set_skip_taskbar(true);
                #[cfg(target_os = "windows")]
                {
                    let _ = win_native::set_tool_window(&window, true);
                }
            }

            let toggle_item = MenuItem::with_id(app, "toggle_show", "Show / Hide Sotto  (Ctrl+Alt+S)", true, None::<&str>)?;
            let listen_item = MenuItem::with_id(app, "toggle_listen", "Start / Stop Voice Notes  (Ctrl+Alt+M)", true, None::<&str>)?;
            let ai_item = MenuItem::with_id(app, "quick_ai", "AI Summarize Active Note  (Ctrl+Alt+A)", true, None::<&str>)?;
            let sep1 = PredefinedMenuItem::separator(app)?;
            let shield_item = MenuItem::with_id(app, "toggle_shield", "Toggle Capture Shield  (Ctrl+Alt+P)", true, None::<&str>)?;
            let ct_item = MenuItem::with_id(app, "toggle_ct", "Toggle Click-Through  (Ctrl+Alt+X)", true, None::<&str>)?;
            let reset_item = MenuItem::with_id(app, "reset_pos", "Reset Position", true, None::<&str>)?;
            let sep2 = PredefinedMenuItem::separator(app)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit Sotto", true, None::<&str>)?;
            let menu = Menu::with_items(
                app,
                &[
                    &toggle_item,
                    &listen_item,
                    &ai_item,
                    &sep1,
                    &shield_item,
                    &ct_item,
                    &reset_item,
                    &sep2,
                    &quit_item,
                ],
            )?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("Sotto v3.2: quiet call companion")
                .show_menu_on_left_click(false)
                .on_menu_event(move |app, event| match event.id.as_ref() {
                    "toggle_show" => toggle_visibility(app),
                    "toggle_listen" => {
                        let _ = app.emit("sotto://toggle-listen", true);
                    }
                    "quick_ai" => {
                        let _ = app.emit("sotto://quick-ai", true);
                    }
                    "toggle_shield" => toggle_shield_from_system(app),
                    "toggle_ct" => toggle_click_through_from_system(app),
                    "reset_pos" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            position_top_right_safe(&w);
                            reapply_and_emit(app);
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_visibility(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            let _ = tray_builder.build(app)?;

            #[cfg(desktop)]
            {
                use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

                let mods = Modifiers::CONTROL | Modifiers::ALT;
                let hk_show = Shortcut::new(Some(mods), Code::KeyS);
                let hk_mic = Shortcut::new(Some(mods), Code::KeyM);
                let hk_ai = Shortcut::new(Some(mods), Code::KeyA);
                let hk_shield = Shortcut::new(Some(mods), Code::KeyP);
                let hk_ct = Shortcut::new(Some(mods), Code::KeyX);

                if let Err(err) = app_handle.plugin(
                    tauri_plugin_global_shortcut::Builder::new()
                        .with_handler(|app, shortcut, event| {
                            if event.state != ShortcutState::Pressed {
                                return;
                            }
                            let mods = Modifiers::CONTROL | Modifiers::ALT;
                            if shortcut.matches(mods, Code::KeyS) {
                                toggle_visibility(app);
                            } else if shortcut.matches(mods, Code::KeyM) {
                                let _ = app.emit("sotto://toggle-listen", true);
                            } else if shortcut.matches(mods, Code::KeyA) {
                                let _ = app.emit("sotto://quick-ai", true);
                            } else if shortcut.matches(mods, Code::KeyP) {
                                toggle_shield_from_system(app);
                            } else if shortcut.matches(mods, Code::KeyX) {
                                toggle_click_through_from_system(app);
                            }
                        })
                        .build(),
                ) {
                    eprintln!("Sotto: could not initialize global shortcuts plugin: {err}");
                }

                let gs = app_handle.global_shortcut();
                for (name, sc) in [
                    ("Ctrl+Alt+S", hk_show),
                    ("Ctrl+Alt+M", hk_mic),
                    ("Ctrl+Alt+A", hk_ai),
                    ("Ctrl+Alt+P", hk_shield),
                    ("Ctrl+Alt+X", hk_ct),
                ] {
                    if let Err(err) = gs.register(sc) {
                        eprintln!("Sotto: could not register global shortcut {name}: {err}");
                    }
                }
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Sotto");
}

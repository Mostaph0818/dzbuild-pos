//! Diagnostic commands. Nothing is sent anywhere: the zip is saved where the owner chooses.

use super::{blocking, save_dialog};
use crate::diagnostics::{CrashRecord, export_to, last_crash, system_info};
use crate::state::{AppState, SharedState};
use pos_core::auth::Permission;
use pos_core::error::AppError;
use pos_core::json::JsonValue;
use pos_core::local::LogLevel;
use pos_docs::diagnostics::BundleSummary;
use serde::Serialize;
use specta::Type;
use std::path::Path;
use tauri::{AppHandle, Manager, State, Window};

#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct DiagnosticInfo {
    /// `crate::diagnostics::system_info`'s keys (`appVersion`, `ramTotalMb`, `webview2`, …).
    #[specta(type = JsonValue)]
    pub system: serde_json::Value,
    pub last_crash: Option<CrashRecord>,
    pub log_level: LogLevel,
}

fn webview(app: &AppHandle) -> Option<String> {
    app.try_state::<crate::webview::WebviewInfo>()
        .and_then(|w| w.0.clone())
}

pub(crate) fn info(st: &AppState, webview: Option<String>) -> Result<DiagnosticInfo, AppError> {
    st.require(Permission::SettingsData)?;
    Ok(DiagnosticInfo {
        system: system_info(webview, Some(st), &st.paths),
        last_crash: last_crash(Path::new(&st.paths.logs_dir)),
        log_level: st.local.get().log_level,
    })
}

#[tauri::command]
#[specta::specta]
pub async fn diagnostics_info(
    app: AppHandle,
    state: State<'_, SharedState>,
) -> Result<DiagnosticInfo, AppError> {
    let st = state.inner().clone();
    let webview = webview(&app);
    blocking(move || info(&st, webview)).await
}

/// The guard of `diagnostics_export`, checked before the dialog opens.
pub(crate) fn may_export(st: &AppState) -> Result<(), AppError> {
    st.require(Permission::SettingsData).map(drop)
}

/// Saves the zip where the owner says (`mizanpos-diagnostic-<YYYYMMDD-HHMM>.zip`); `None`
/// when the dialog is cancelled.
#[tauri::command]
#[specta::specta]
pub async fn diagnostics_export(
    app: AppHandle,
    window: Window,
    state: State<'_, SharedState>,
) -> Result<Option<BundleSummary>, AppError> {
    let st = state.inner().clone();
    may_export(&st)?;
    let webview = webview(&app);
    blocking(move || {
        let name = format!(
            "mizanpos-diagnostic-{}.zip",
            pos_core::time::algiers_datetime(st.now()).format("%Y%m%d-%H%M")
        );
        let Some(out) = save_dialog(&app, &window, &name, &["zip"])? else {
            return Ok(None);
        };
        let system = system_info(webview, Some(&st), &st.paths);
        export_to(&st, &st.paths, system, &out).map(Some)
    })
    .await
}

/// Saved in `local.json` (journaled `local.updated`) and applied to the running log at once.
pub(crate) fn set_log_level(st: &AppState, level: LogLevel) -> Result<LogLevel, AppError> {
    let session = st.require(Permission::SettingsData)?;
    st.local
        .update(&st.db, session.actor(), |c| c.log_level = level)?;
    if let Err(error) = crate::logging::set_level(level) {
        tracing::warn!(%error, "the log level applies at the next start");
    }
    Ok(level)
}

#[tauri::command]
#[specta::specta]
pub async fn diagnostics_set_log_level(
    state: State<'_, SharedState>,
    level: LogLevel,
) -> Result<LogLevel, AppError> {
    let st = state.inner().clone();
    blocking(move || set_log_level(&st, level)).await
}

/// Anyone signed in sees the last crash (About): a cashier tells the owner.
pub(crate) fn crash(st: &AppState) -> Result<Option<CrashRecord>, AppError> {
    st.session()?;
    Ok(last_crash(Path::new(&st.paths.logs_dir)))
}

#[tauri::command]
#[specta::specta]
pub async fn app_last_crash(
    state: State<'_, SharedState>,
) -> Result<Option<CrashRecord>, AppError> {
    let st = state.inner().clone();
    blocking(move || crash(&st)).await
}

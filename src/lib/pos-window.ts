/** The till in its own window: the sidebar has no POS entry, the top bar opens this
 * window, and closing it leaves the main window on the dashboard it came from.
 * Outside Tauri (tests, browser preview) it falls back to routing to /pos. */
export async function openPosWindow(fallback: () => void): Promise<void> {
  try {
    const { WebviewWindow } = await import("@tauri-apps/api/webviewWindow");
    const existing = await WebviewWindow.getByLabel("pos");
    if (existing) {
      await existing.unminimize().catch(() => undefined);
      await existing.show().catch(() => undefined);
      await existing.setFocus().catch(() => undefined);
      return;
    }
    const win = new WebviewWindow("pos", {
      url: "index.html?window=pos",
      title: "mizanpos",
      width: 1280,
      height: 800,
      minWidth: 1024,
      minHeight: 640,
      center: true,
      maximized: true,
      resizable: true,
    });
    await new Promise<void>((resolve, reject) => {
      void win.once("tauri://created", () => resolve());
      void win.once("tauri://error", (event) => reject(new Error(String(event.payload))));
    });
  } catch {
    fallback();
  }
}

/** This window is the till window (opened with ?window=pos): it lands on /pos. */
export function isPosWindow(): boolean {
  try {
    return new URLSearchParams(window.location.search).get("window") === "pos";
  } catch {
    return false;
  }
}

import { useEffect, useRef } from "react";

export type Hotkey =
  | "F1"
  | "F2"
  | "F3"
  | "F4"
  | "F5"
  | "F6"
  | "F7"
  | "F8"
  | "F9"
  | "F10"
  | "F11"
  | "F12"
  | "Escape"
  | `Ctrl+${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}`;

/** F-keys, Esc and Ctrl+digit for a screen (UX-017; the packs' till keys are Ctrl+1…Ctrl+9). A
 * dialog, when open, owns the keyboard. The digit is read from the physical key too, so an
 * AZERTY or Arabic layout (where the top row types `&é"'…` without Shift) gives the same key. */
export function useHotkeys(map: Partial<Record<Hotkey, () => void>>, enabled = true): void {
  const current = useRef(map);
  useEffect(() => {
    current.current = map;
  });
  useEffect(() => {
    if (!enabled) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      const digit = /^Digit([0-9])$/.exec(event.code)?.[1] ?? (/^[0-9]$/.test(event.key) ? event.key : null);
      const key = event.ctrlKey ? (digit === null ? null : `Ctrl+${digit}`) : event.key;
      const action = key === null ? undefined : current.current[key as Hotkey];
      if (action) {
        event.preventDefault();
        action();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}

/** A Ctrl shortcut of a screen (Ctrl+S saves a draft, Ctrl+D loads a quote at the till): read
 * while a field has the focus too, by the physical key so an AZERTY or Arabic layout types it
 * the same. A dialog, when open, owns the keyboard. */
export function useCtrlHotkey(letter: string, action: () => void, enabled = true): void {
  const current = useRef(action);
  useEffect(() => {
    current.current = action;
  });
  useEffect(() => {
    if (!enabled) return undefined;
    const code = `Key${letter.toUpperCase()}`;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      if (event.code !== code && event.key.toLowerCase() !== letter.toLowerCase()) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      event.preventDefault();
      current.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, letter]);
}

/** The sale screen's fixed Ctrl shortcuts: confirm the sale, add an item that is not in the
 * list, and clear the whole cart. */
export type SaleShortcut = "confirm" | "openItem" | "clearCart";

/** Which sale shortcut a press is, if any. Ctrl+Plus is read by the key it types (`+`, or `=`
 * for the same key without Shift) and by the numpad's add key, so the layout does not matter;
 * Ctrl+Shift+= types `+` and counts as Ctrl+Plus. */
export function saleShortcutOf(
  event: Pick<KeyboardEvent, "key" | "code" | "ctrlKey" | "altKey" | "metaKey" | "shiftKey">,
): SaleShortcut | null {
  if (!event.ctrlKey || event.altKey || event.metaKey) return null;
  if (!event.shiftKey && (event.code === "Space" || event.key === " " || event.key === "Spacebar")) {
    return "confirm";
  }
  if (event.key === "+" || event.key === "=" || event.code === "Equal" || event.code === "NumpadAdd") {
    return "openItem";
  }
  if (!event.shiftKey && (event.key === "Delete" || event.code === "Delete")) return "clearCart";
  return null;
}

/** The sale screen's Ctrl shortcuts, read while the scan field has the focus too. A dialog,
 * when open, owns the keyboard. */
export function useSaleShortcuts(actions: Record<SaleShortcut, () => void>, enabled = true): void {
  const current = useRef(actions);
  useEffect(() => {
    current.current = actions;
  });
  useEffect(() => {
    if (!enabled) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const shortcut = saleShortcutOf(event);
      if (shortcut === null) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      event.preventDefault();
      // before the scan field's own keys: Ctrl+Delete clears the cart, it does not void a line
      event.stopPropagation();
      current.current[shortcut]();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [enabled]);
}

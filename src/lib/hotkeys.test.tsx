import { fireEvent, render, renderHook } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "@/components/ui/dialog";
import { saleShortcutOf, useHotkeys, useSaleShortcuts } from "@/lib/hotkeys";

function Probe({ onPay, dialogOpen }: { onPay: () => void; dialogOpen: boolean }) {
  useHotkeys({ F12: onPay });
  return (
    <Dialog open={dialogOpen} onOpenChange={() => undefined} title="Remise">
      <p>…</p>
    </Dialog>
  );
}

describe("useHotkeys", () => {
  it("runs the action and stops the browser's own F12", () => {
    const onPay = vi.fn();
    render(<Probe onPay={onPay} dialogOpen={false} />);
    const event = new KeyboardEvent("keydown", { key: "F12", cancelable: true, bubbles: true });
    window.dispatchEvent(event);
    expect(onPay).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it("fires Ctrl+digit keys and ignores Alt", async () => {
    const fired: string[] = [];
    renderHook(() => useHotkeys({ "Ctrl+2": () => fired.push("flexy"), F12: () => fired.push("pay") }));
    await userEvent.keyboard("{Control>}2{/Control}");
    await userEvent.keyboard("{Alt>}2{/Alt}");
    await userEvent.keyboard("{F12}");
    expect(fired).toEqual(["flexy", "pay"]);
  });

  it("leaves the keyboard to an open dialog", () => {
    const onPay = vi.fn();
    render(<Probe onPay={onPay} dialogOpen />);
    fireEvent.keyDown(window, { key: "F12" });
    expect(onPay).not.toHaveBeenCalled();
  });
});

describe("sale shortcuts", () => {
  const press = (init: KeyboardEventInit) =>
    saleShortcutOf(new KeyboardEvent("keydown", { ctrlKey: true, ...init }));

  it("reads Ctrl+Space, Ctrl+Plus in its forms, and Ctrl+Delete", () => {
    expect(press({ key: " ", code: "Space" })).toBe("confirm");
    expect(press({ key: "+", code: "Equal", shiftKey: true })).toBe("openItem");
    expect(press({ key: "=", code: "Equal" })).toBe("openItem");
    expect(press({ key: "+", code: "NumpadAdd" })).toBe("openItem");
    expect(press({ key: "Delete", code: "Delete" })).toBe("clearCart");
  });

  it("ignores the same keys without Ctrl, or with Alt", () => {
    expect(saleShortcutOf(new KeyboardEvent("keydown", { key: " ", code: "Space" }))).toBeNull();
    expect(press({ key: "+", code: "NumpadAdd", altKey: true })).toBeNull();
    expect(press({ key: "Delete", code: "Delete", shiftKey: true })).toBeNull();
  });

  it("runs the actions and leaves an open dialog its keyboard", () => {
    const fired: string[] = [];
    function SaleProbe({ dialogOpen }: { dialogOpen: boolean }) {
      useSaleShortcuts({
        confirm: () => fired.push("confirm"),
        openItem: () => fired.push("openItem"),
        clearCart: () => fired.push("clearCart"),
      });
      return (
        <Dialog open={dialogOpen} onOpenChange={() => undefined} title="Article libre">
          <p>…</p>
        </Dialog>
      );
    }
    const { rerender } = render(<SaleProbe dialogOpen={false} />);
    fireEvent.keyDown(window, { key: " ", code: "Space", ctrlKey: true });
    fireEvent.keyDown(window, { key: "=", code: "Equal", ctrlKey: true });
    fireEvent.keyDown(window, { key: "Delete", code: "Delete", ctrlKey: true });
    expect(fired).toEqual(["confirm", "openItem", "clearCart"]);
    rerender(<SaleProbe dialogOpen />);
    fireEvent.keyDown(window, { key: " ", code: "Space", ctrlKey: true });
    expect(fired).toHaveLength(3);
  });
});

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AboutSettings } from "@/features/settings/AboutSettings";
import { DiagnosticsSettings } from "@/features/settings/DiagnosticsSettings";
import { appInfoFixture, cashierSession, ownerSession, settingsValues } from "@/test/fixtures";
import { mockCommands, renderWithProviders } from "@/test/render";

const info = {
  system: {
    os: "Windows 10 Pro 22H2",
    ramTotalMb: 4_096,
    ramAvailableMb: 1_580,
    processMemoryMb: 212,
    webview2: "141.0.3537.71",
    coldStartMs: 1_840,
    dataDiskFreeMb: 40_960,
    crashDumps: 0,
  },
  lastCrash: {
    at: "2026-09-28 12:00:00.000 Algiers",
    message: "panic in thread 'main': index out of bounds",
  },
  logLevel: "info",
};

describe("Settings › Diagnostic", () => {
  it("shows this PC, exports the zip and changes the log level", async () => {
    const calls = mockCommands({
      settings_get: ({ key }: Record<string, unknown>) => settingsValues[String(key)],
      diagnostics_info: () => info,
      diagnostics_export: () => ({ entries: ["LISEZ-MOI.txt", "system.json"], bytes: 20_480 }),
      diagnostics_set_log_level: ({ level }: Record<string, unknown>) => level,
    });
    const user = userEvent.setup();
    renderWithProviders(<DiagnosticsSettings session={ownerSession} />);
    expect(await screen.findByText("212 Mo")).toBeInTheDocument();
    expect(screen.getByText(/index out of bounds/)).toBeInTheDocument();
    expect(screen.getByText(/ni vos clients, ni vos ventes/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Exporter le diagnostic (.zip)" }));
    expect(await screen.findByText("Diagnostic enregistré (2 fichiers).")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Détail des journaux techniques"), "debug");
    await waitFor(() => expect(calls).toContain("diagnostics_set_log_level"));
  });

  it("shows the last crash in About to every user, without the diagnostic link for a cashier", async () => {
    mockCommands({
      app_info: () => appInfoFixture,
      app_last_crash: () => info.lastCrash,
    });
    renderWithProviders(<AboutSettings session={cashierSession} />);
    expect(await screen.findByText(/Dernier plantage/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ouvrir le diagnostic" })).not.toBeInTheDocument();
  });
});

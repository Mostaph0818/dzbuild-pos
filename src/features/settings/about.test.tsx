import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AboutSettings } from "@/features/settings/AboutSettings";
import { appInfoFixture, ownerSession } from "@/test/fixtures";
import { mockCommands, renderWithProviders } from "@/test/render";

function mockAbout() {
  const opened: unknown[] = [];
  mockCommands({
    app_info: () => appInfoFixture,
    app_last_crash: () => null,
    app_open_link: ({ kind }: Record<string, unknown>) => {
      opened.push(kind);
      return null;
    },
  });
  return opened;
}

describe("Settings › About", () => {
  it("shows the app info without a support card", async () => {
    mockAbout();
    renderWithProviders(<AboutSettings session={ownerSession} />);
    expect(await screen.findByRole("heading", { name: "mizanpos" })).toBeInTheDocument();
    expect(screen.queryByText(/assistance|support/i)).toBeNull();
  });
});

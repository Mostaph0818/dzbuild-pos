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
    support_contact: () => ({ whatsapp: null, url: null, label: null }),
    app_open_link: ({ kind }: Record<string, unknown>) => {
      opened.push(kind);
      return null;
    },
  });
  return opened;
}

describe("Settings › About (free edition)", () => {
  it("says the POS is free, with no word of a licence to activate", async () => {
    mockAbout();
    renderWithProviders(<AboutSettings session={ownerSession} />);
    expect(
      await screen.findByText(
        "mizanpos est gratuit : pas de licence, pas de clé, pas d'abonnement. Les mises à jour sont gratuites aussi.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Réglages › Licence/)).toBeNull();
    expect(screen.queryByText(/essai|activer/i)).toBeNull();
  });
});

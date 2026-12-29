import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/app/App";
import { useCart } from "@/features/pos/cart-store";
import { cashierSession, companyFixture, ownerTile, settingsValues } from "@/test/fixtures";
import {
  cashSessionFixture,
  categoriesFixture,
  previewFixture,
  priceLevelsFixture,
  productHitsFixture,
  saleDoneFixture,
  scanHitFixture,
  taxRatesFixture,
} from "@/test/fixtures-m1";
import { activeStatus } from "@/test/fixtures-m9";
import { type Handler, mockCommands } from "@/test/render";
import { scanUntilLooked } from "@/test/scan";
import { allowedOf, fixedOf, tillPayment } from "./till-payment";

// The whole app renders here (see payment.test.tsx): generous waits.
vi.setConfig({ testTimeout: 30_000 });
const WAIT = { timeout: 10_000 };

/** The codes the screen asked the backend for (see `scanUntilLooked`). */
let lookups = 0;

const printer = {
  version: 1,
  printers: [
    { id: "p1", name: "Caisse 1", transport: { kind: "windows", printerName: "XP-80C" }, profile: {} },
  ],
  receiptPrinterId: "p1",
  receipt: {
    printByDefault: true,
    openDrawerOnCash: true,
    drawerBeforePrint: false,
    logo: true,
    secondLang: null,
  },
  scanner: { layout: "us" },
};

/** The shop's BNA terminal: a card payment type without a reference. */
const bnaTerminal = {
  id: "pt-bna",
  code: "tpe_bna",
  nameAr: "جهاز BNA",
  nameFr: "TPE BNA",
  nameEn: "BNA terminal",
  baseMethod: "card_cib" as const,
  requiresReference: false,
  sortOrder: 0,
  archived: false,
};

type Tender = { method: string; amount: number };

/** The backend: 300,00 DA of milk; 5 DA duty when cash is used; change and missing from the tenders. */
function preview({ input }: Record<string, unknown>) {
  const tenders = (input as { tenders: Tender[] }).tenders ?? [];
  const storeCredit = (input as { storeCredit: number | null }).storeCredit ?? 0;
  const cash = tenders.filter((p) => p.method === "cash").reduce((s, p) => s + p.amount, 0);
  const card = tenders.filter((p) => p.method !== "cash").reduce((s, p) => s + p.amount, 0);
  const duty = card >= 30_000 ? 0 : 500;
  const base = previewFixture(30_000, cash, duty);
  const paid = cash + card + storeCredit;
  const due = 30_000 + duty;
  return {
    ...base,
    settlement: {
      ...base.settlement,
      nonCash: card,
      cashTendered: cash,
      paidTotal: paid,
      missing: Math.max(0, due - paid),
      change: Math.max(0, paid - due),
      stampCharged: duty,
      stampDuty: duty,
      totalDue: due,
      tenders,
    },
  };
}

function mockTill(settings: Record<string, unknown>, extra: Record<string, Handler> = {}) {
  const values: Record<string, unknown> = { ...settingsValues, ...settings };
  return mockCommands({
    app_startup_error: () => null,
    app_startup_notices: () => [],
    license_status: () => activeStatus,
    setup_status: () => ({ completed: true, hasOwner: true, terminalCode: "C1", loginLang: "fr" }),
    auth_session: () => cashierSession,
    auth_list_users: () => [ownerTile],
    company_get: () => ({ ...companyFixture, defaultDocLang: "fr" }),
    settings_get: ({ key }) => values[String(key)] ?? null,
    datapack_get: () => ({ nifLengths: [15, 18], wilayas: [] }),
    hardware_get: () => printer,
    cash_current: () => cashSessionFixture,
    catalog_categories_list: () => categoriesFixture,
    catalog_price_levels_list: () => priceLevelsFixture,
    catalog_tax_rates_list: () => taxRatesFixture,
    products_grid: () => productHitsFixture,
    products_find_by_code: () => {
      lookups += 1;
      return { ...scanHitFixture, packQty: 2_000 };
    },
    payment_types_list: () => [bnaTerminal],
    sales_held: () => [],
    sales_preview: preview,
    ...extra,
  });
}

/** The cashier lands on the back office, opens the till from the top bar, scans two bottles. */
async function ringUp() {
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole("button", { name: "Vendre" }, WAIT));
  const field = await screen.findByLabelText("Scanner ou rechercher un produit", {}, WAIT);
  await scanUntilLooked(field, "6130000000017", () => lookups);
  await screen.findByText("2 × Lait Candia 1 L", {}, WAIT);
  return { user, field };
}

const RETURN = {
  originalId: "d-0",
  lines: [
    {
      originLineId: "l-0",
      productId: null,
      qty: 1_000,
      unitPrice: null,
      restock: true,
      reason: "changed_mind" as const,
      note: null,
    },
  ],
  refundMethod: "cash" as const,
  refundReference: null,
  lang: "fr" as const,
  note: null,
};

describe("the till's payment settings (pure)", () => {
  it("reads the defaults, a narrowed list and a vanished custom type", () => {
    expect(tillPayment(undefined, undefined, undefined, undefined)).toMatchObject({
      fixed: null,
      prefill: false,
      allowed: ["cash", "card_cib", "edahabia", "baridimob", "cheque", "transfer", "credit", "voucher"],
    });
    // the dialog's order, whatever the stored order; an empty or unreadable list is every method
    expect(allowedOf(["voucher", "card_cib"])).toEqual(["card_cib", "voucher"]);
    expect(allowedOf([])).toHaveLength(8);
    expect(tillPayment("ask", "cash", ["edahabia"], undefined)).toMatchObject({
      fixed: null,
      prefill: true,
      allowed: ["edahabia"],
    });
    expect(fixedOf("baridimob", undefined)).toEqual({ method: "baridimob", type: null });
    expect(fixedOf("type:pt-bna", [bnaTerminal])).toEqual({ method: "card_cib", type: bnaTerminal });
    // archived, asking a reference, or riding a cheque: the till asks instead
    expect(fixedOf("type:pt-bna", [{ ...bnaTerminal, archived: true }])).toBeNull();
    expect(fixedOf("type:pt-bna", [{ ...bnaTerminal, requiresReference: true }])).toBeNull();
    expect(fixedOf("type:pt-bna", [{ ...bnaTerminal, baseMethod: "cheque" }])).toBeNull();
    expect(fixedOf("type:pt-gone", [bnaTerminal])).toBeNull();
    expect(tillPayment("fixed", "type:pt-gone", undefined, [])).toMatchObject({
      fixed: null,
      prefill: false,
    });
  });
});

describe("confirming a sale at the till (no payment-method step)", () => {
  beforeEach(() => {
    useCart.getState().clear("fr");
    lookups = 0;
  });

  it("F12 finishes the sale in exact cash for the backend's amount due, without the dialog", async () => {
    const created: Record<string, unknown>[] = [];
    mockTill(
      { "payments.till_mode": "fixed", "payments.fixed_method": "cash" },
      {
        sales_create: (args) => {
          created.push(args);
          return saleDoneFixture;
        },
      },
    );
    const { user } = await ringUp();
    await user.keyboard("{F12}");
    const done = await screen.findByRole("dialog", { name: "Vente encaissée" }, WAIT);
    expect(screen.queryByRole("dialog", { name: "Encaissement" })).not.toBeInTheDocument();
    // 300,00 DA and the 5 DA stamp duty on a cash payment, as the backend counts them
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      request: {
        printReceipt: true,
        sale: { payments: [{ method: "cash", amount: 30_500, reference: null }] },
        extras: { paymentTypes: [] },
      },
    });
    expect((created[0]?.request as { sale: { payments: unknown[] } }).sale.payments).toHaveLength(1);
    expect(useCart.getState().lines).toHaveLength(0);
    expect(within(done).getByText("TK2026-C1-000123")).toBeInTheDocument();
    // Enter on the done screen starts the next sale
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Vente encaissée" })).toBeNull());
    expect(screen.getByLabelText("Scanner ou rechercher un produit")).toHaveFocus();
  });

  it("Enter in the empty scan field confirms like F12", async () => {
    const created: unknown[] = [];
    mockTill(
      { "payments.till_mode": "fixed", "payments.fixed_method": "cash" },
      {
        sales_create: (args) => {
          created.push(args);
          return saleDoneFixture;
        },
      },
    );
    const { user, field } = await ringUp();
    field.focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("dialog", { name: "Vente encaissée" }, WAIT)).toBeInTheDocument();
    expect(created).toHaveLength(1);
  });

  it("a fixed card method in Settings does not change the direct exact-cash confirmation", async () => {
    const created: unknown[] = [];
    mockTill(
      { "payments.till_mode": "fixed", "payments.fixed_method": "type:pt-bna" },
      {
        sales_create: (args) => {
          created.push(args);
          return saleDoneFixture;
        },
      },
    );
    const { user } = await ringUp();
    await user.keyboard("{F12}");
    expect(await screen.findByRole("dialog", { name: "Vente encaissée" }, WAIT)).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Encaissement" })).toBeNull();
    expect(created).toEqual([
      expect.objectContaining({
        request: expect.objectContaining({
          sale: expect.objectContaining({
            payments: [
              { method: "cash", amount: 30_500, reference: null, chequeBank: null, chequeDate: null },
            ],
          }),
          extras: expect.objectContaining({ paymentTypes: [] }),
        }),
      }),
    ]);
  });

  it("a narrowed method list in Settings opens no method choice either", async () => {
    const created: unknown[] = [];
    mockTill(
      { "payments.allowed_methods": ["card_cib", "edahabia"] },
      {
        sales_create: (args) => {
          created.push(args);
          return saleDoneFixture;
        },
      },
    );
    const { user } = await ringUp();
    await user.click(screen.getByRole("button", { name: /Confirmer la vente/ }));
    expect(await screen.findByRole("dialog", { name: "Vente encaissée" }, WAIT)).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Encaissement" })).toBeNull();
    expect(created).toEqual([
      expect.objectContaining({
        request: expect.objectContaining({
          sale: expect.objectContaining({
            payments: [expect.objectContaining({ method: "cash", amount: 30_500 })],
          }),
        }),
      }),
    ]);
  });

  it("a pending exchange confirms directly: its value plus the exact cash rest", async () => {
    const created: unknown[] = [];
    const exchanged: unknown[] = [];
    mockTill(
      {},
      {
        sales_create: (args) => {
          created.push(args);
          return saleDoneFixture;
        },
        returns_exchange: (args) => {
          exchanged.push(args);
          return {
            exchange: {
              returned: {
                document: saleDoneFixture.sale.document,
                refund: 0,
                storeCredit: 10_000,
              },
              sale: saleDoneFixture.sale,
              netToPay: 20_500,
            },
            printQueued: true,
          };
        },
      },
    );
    useCart.getState().startExchange({ input: RETURN, value: 10_000, originalNumber: "TK2026-C1-000100" });
    const { user } = await ringUp();
    await user.keyboard("{Control>} {/Control}");
    expect(await screen.findByRole("dialog", { name: "Vente encaissée" }, WAIT)).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Encaissement" })).toBeNull();
    expect(created).toHaveLength(0);
    expect(exchanged).toHaveLength(1);
    expect(exchanged[0]).toMatchObject({
      request: {
        ret: RETURN,
        sale: { payments: [{ method: "cash", amount: 20_500 }] },
      },
    });
    expect(useCart.getState().exchange).toBeNull();
  });

  it("a refusal is a plain notice on the sale screen, with no payment dialog", async () => {
    mockTill(
      {},
      { sales_create: () => Promise.reject({ code: "stock_insufficient", details: { shortages: [] } }) },
    );
    const { user } = await ringUp();
    await user.keyboard("{F12}");
    expect(await screen.findByRole("alert", {}, WAIT)).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Encaissement" })).toBeNull();
    expect(useCart.getState().lines).toHaveLength(1);
  });
});

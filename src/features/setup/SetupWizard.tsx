import { type FormEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { PinInput } from "@/components/pin-pad";
import { RadioCards } from "@/components/radio-cards";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { JoinWizard } from "@/features/network/JoinWizard";
import { SCALE_ACTIVITIES } from "@/features/packs/modules";
import { markUrl } from "@/lib/brand";
import { toAsciiDigits } from "@/lib/digits";
import { LANGS, currentLang, setLanguage } from "@/lib/i18n";
import { useDatapack, useOpenLink } from "@/lib/ipc/app";
import { useHardwareConfig, useSaveHardware } from "@/lib/ipc/hardware";
import { useCompleteFirstRun, useFinishSetup } from "@/lib/ipc/setup";
import type {
  HardwareConfig,
  PriceMode,
  PrinterConfig,
  ScaleConfig,
  ShopActivity,
  TaxRegime,
} from "@/lib/ipc/types";
import { localizedName } from "@/lib/names";
import { pinErrors } from "@/lib/pin";
import { useErrorText, useFieldError } from "@/lib/use-error-text";
import { useLang } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { FirstScreenOptions } from "./FirstScreenOptions";
import { initialSetupLang, rememberSetupLang } from "./setup-lang";
import { PrinterStep } from "./PrinterStep";
import { ScaleStep } from "./ScaleStep";
import { TemplateStep } from "./TemplateStep";

type Step = "language" | "shop" | "owner" | "hardware" | "printer" | "scale";

/** The shop and its owner exist from the hardware step on: there is no way back. */
const CREATED_STEPS: readonly Step[] = ["hardware", "printer", "scale"];

export interface ShopDraft {
  shopName: string;
  activity: ShopActivity;
  taxRegime: TaxRegime;
  priceMode: PriceMode;
  wilaya: string;
  phone: string;
}

export interface OwnerDraft {
  ownerName: string;
  /** The owner's choice: protect the account with a PIN, or sign in with no code. */
  usePin: boolean;
  pin: string;
  pinConfirm: string;
}

type Errors = Partial<Record<string, string>>;

export function validateShop(shop: ShopDraft): Errors {
  const name = shop.shopName.trim();
  if (!name) return { shopName: "validation:required" };
  if (name.length > 80) return { shopName: "validation:tooLong" };
  return {};
}

export function validateOwner(owner: OwnerDraft): Errors {
  const errors: Errors = owner.usePin ? { ...pinErrors(owner.pin, owner.pinConfirm) } : {};
  if (!owner.ownerName.trim()) errors.ownerName = "validation:required";
  return errors;
}

export function SetupWizard() {
  const { t } = useTranslation();
  const lang = useLang();
  // The language chosen on this PC before (leaving the demo, a restart before the setup ends),
  // else Windows' own when it is Arabic or English.
  useEffect(() => {
    const wanted = initialSetupLang();
    if (wanted !== currentLang()) void setLanguage(wanted);
  }, []);
  const errorText = useErrorText();
  const wilayas = useDatapack().data?.wilayas ?? [];
  const complete = useCompleteFirstRun();
  const finish = useFinishSetup();
  const saveHardware = useSaveHardware();
  const openLink = useOpenLink();
  const [step, setStep] = useState<Step>("language");
  // A new shop, or a till of a shop whose main PC already runs on this network (LAN-001).
  const [mode, setMode] = useState<"new" | "join">("new");
  const [joining, setJoining] = useState(false);
  // The shop and its owner exist from the hardware step on: hardware_get needs the owner signed in.
  const hardware = useHardwareConfig(CREATED_STEPS.includes(step));
  // What this PC has, as the owner answers on the hardware step (yes until they say no;
  // hardware already configured on this PC also defaults to yes, seeded below).
  const [presence, setPresence] = useState({ printer: true, drawer: true });
  const presenceTouched = useRef(false);
  useEffect(() => {
    const data = hardware.data;
    if (!data || presenceTouched.current) return;
    setPresence({
      printer: (data.printers?.length ?? 0) > 0 || data.hasPrinter !== false,
      drawer: data.drawer?.kind === "serial" || data.hasDrawer !== false,
    });
  }, [hardware.data]);
  const answerPresence = (next: { printer: boolean; drawer: boolean }) => {
    presenceTouched.current = true;
    setPresence(next);
  };
  const [printer, setPrinter] = useState<PrinterConfig | null>(null);
  // The scale chosen in the scale step; `undefined` until the owner touches it.
  const [scale, setScale] = useState<ScaleConfig | null | undefined>(undefined);
  const [shop, setShop] = useState<ShopDraft>({
    shopName: "",
    activity: "general",
    taxRegime: "ifu",
    priceMode: "ttc",
    wilaya: "",
    phone: "",
  });
  const [owner, setOwner] = useState<OwnerDraft>({ ownerName: "", usePin: true, pin: "", pinConfirm: "" });
  const [errors, setErrors] = useState<Errors>({});
  const steps: readonly Step[] = [
    "language",
    "shop",
    "owner",
    "hardware",
    // No printer: no printer step at all. ONB-009: the scale, for activities that weigh.
    ...(presence.printer ? (["printer"] as const) : []),
    ...(SCALE_ACTIVITIES.includes(shop.activity) ? (["scale"] as const) : []),
  ];
  const stepIndex = Math.max(0, steps.indexOf(step));
  const last = steps[steps.length - 1];
  const errorOf = useFieldError(errors);
  const scaleDraft: HardwareConfig = {
    ...(hardware.data ?? {}),
    scale: scale === undefined ? (hardware.data?.scale ?? null) : scale,
  };

  const goBack = () => {
    setErrors({});
    setStep(steps[Math.max(0, stepIndex - 1)] ?? "language");
  };
  const goNext = () => setStep(steps[Math.min(steps.length - 1, stepIndex + 1)] ?? step);
  /** Saves the hardware answers (and the printer/scale chosen, if any), then opens the app. */
  const saveAndFinish = (withScale: boolean) => {
    const scaleChosen = withScale && scale !== undefined;
    // hardware.json belongs to the PC and may outlive a reinstall: keep what it already
    // holds. Unreadable, it is left alone rather than overwritten with just the answers.
    const current = hardware.data;
    if (!current) {
      finish();
      return;
    }
    saveHardware.mutate(
      {
        ...current,
        hasPrinter: presence.printer,
        hasDrawer: presence.drawer,
        ...(presence.printer && printer
          ? {
              printers: [...(current.printers ?? []).filter((p) => p.id !== printer.id), printer],
              receiptPrinterId: printer.id,
            }
          : {}),
        ...(scaleChosen ? { scale } : {}),
      },
      { onSuccess: finish },
    );
  };
  /** "Passer": the printer step goes on without a printer; the scale step ends without it. */
  const skip = () => {
    if (step === "printer") {
      setPrinter(null);
      if (step === last) saveAndFinish(false);
      else goNext();
    } else saveAndFinish(false);
  };
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (step === "language" && mode === "join") {
      setJoining(true);
      return;
    }
    if (step === last) {
      saveAndFinish(true);
      return;
    }
    if (step === "hardware" || step === "printer") {
      goNext();
      return;
    }
    const found = step === "shop" ? validateShop(shop) : step === "owner" ? validateOwner(owner) : {};
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (step === "owner") {
      const phone = toAsciiDigits(shop.phone.trim());
      complete.mutate(
        {
          lang,
          shopName: shop.shopName.trim(),
          activity: shop.activity,
          taxRegime: shop.taxRegime,
          priceMode: shop.priceMode,
          wilaya: shop.wilaya === "" ? null : shop.wilaya,
          phone: phone === "" ? null : phone,
          ownerName: owner.ownerName.trim(),
          ownerPin: owner.usePin ? owner.pin : null,
        },
        { onSuccess: () => setStep("hardware") },
      );
      return;
    }
    goNext();
  };

  if (joining) {
    return (
      <div className="min-h-dvh bg-bg px-4 pt-8 pb-[calc(2rem+var(--osk-inset,0px))] text-ink">
        <div className="mx-auto flex max-w-2xl flex-col gap-6">
          <header className="flex items-center gap-3">
            <img src={markUrl} alt="" className="size-12" />
            <h1 className="text-3xl font-bold">{t("setup:title")}</h1>
          </header>
          <Card>
            <JoinWizard onBack={() => setJoining(false)} />
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-bg px-4 pt-8 pb-[calc(2rem+var(--osk-inset,0px))] text-ink">
      <form
        noValidate
        onSubmit={onSubmit}
        onKeyDown={(event) => {
          // the shop exists from the hardware step on: there is no way back
          if (event.key === "Escape" && (step === "shop" || step === "owner")) goBack();
        }}
        className="mx-auto flex max-w-2xl flex-col gap-6"
      >
        <header className="flex items-center gap-3">
          <img src={markUrl} alt="" className="size-12" />
          <h1 className="text-3xl font-bold">{t("setup:title")}</h1>
        </header>

        <div className="flex flex-col gap-2">
          <div
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={stepIndex + 1}
            aria-label={t("setup:progress", { step: stepIndex + 1, total: steps.length })}
            className="h-2 overflow-hidden rounded-full bg-surface-2"
          >
            <div
              className="h-full bg-brand transition-all"
              style={{ inlineSize: `${((stepIndex + 1) / steps.length) * 100}%` }}
            />
          </div>
          <ol className="flex justify-between text-sm text-ink-2">
            {steps.map((name, index) => (
              <li
                key={name}
                aria-current={index === stepIndex ? "step" : undefined}
                className={cn(index === stepIndex && "font-bold text-ink")}
              >
                {t(`setup:steps.${name}`)}
              </li>
            ))}
          </ol>
        </div>

        <Card>
          {step === "language" ? (
            <fieldset className="flex flex-col gap-4">
              <legend className="text-2xl font-bold">{t("setup:language.title")}</legend>
              <p className="text-ink-2">{t("setup:language.hint")}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {LANGS.map((option) => (
                  <Button
                    key={option}
                    size="lg"
                    variant="outline"
                    lang={option}
                    aria-pressed={lang === option}
                    className={cn(lang === option && "border-brand bg-brand-soft")}
                    onClick={() => {
                      rememberSetupLang(option);
                      void setLanguage(option);
                    }}
                  >
                    {t(`common:languages.${option}`)}
                  </Button>
                ))}
              </div>
              <RadioCards
                legend={t("sync:lan.setup.choiceTitle")}
                name="pc-mode"
                value={mode}
                onChange={setMode}
                options={[
                  { value: "new", label: t("sync:lan.setup.newShop"), hint: t("sync:lan.setup.newShopHelp") },
                  {
                    value: "join",
                    label: t("sync:lan.setup.joinShop"),
                    hint: t("sync:lan.setup.joinShopHelp"),
                  },
                ]}
              />
            </fieldset>
          ) : null}

          {step === "shop" ? (
            <fieldset className="flex flex-col gap-4">
              <legend className="text-2xl font-bold">{t("setup:shop.title")}</legend>
              <Field id="shop-name" label={t("setup:shop.name")} error={errorOf("shopName")}>
                <Input
                  id="shop-name"
                  autoFocus
                  dir="auto"
                  aria-invalid={Boolean(errors.shopName)}
                  value={shop.shopName}
                  onChange={(event) => setShop({ ...shop, shopName: event.target.value })}
                />
              </Field>
              <TemplateStep value={shop.activity} onChange={(activity) => setShop({ ...shop, activity })} />
              <RadioCards
                legend={t("setup:shop.regime")}
                name="taxRegime"
                value={shop.taxRegime}
                onChange={(taxRegime) => setShop({ ...shop, taxRegime })}
                options={[
                  { value: "ifu", label: t("setup:shop.regimeIfu"), hint: t("setup:shop.regimeIfuHint") },
                  { value: "reel", label: t("setup:shop.regimeReel"), hint: t("setup:shop.regimeReelHint") },
                ]}
              />
              <RadioCards
                legend={t("setup:shop.priceMode")}
                name="priceMode"
                value={shop.priceMode}
                onChange={(priceMode) => setShop({ ...shop, priceMode })}
                options={[
                  { value: "ttc", label: t("setup:shop.priceTtc") },
                  { value: "ht", label: t("setup:shop.priceHt") },
                ]}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="shop-wilaya" label={t("setup:shop.wilaya")} optional={t("setup:shop.optional")}>
                  <NativeSelect
                    id="shop-wilaya"
                    value={shop.wilaya}
                    onChange={(event) => setShop({ ...shop, wilaya: event.target.value })}
                  >
                    <option value="">{t("setup:shop.wilayaNone")}</option>
                    {wilayas.map((w) => (
                      <option key={w.code} value={w.code}>{`${w.code} ${localizedName(w, lang)}`}</option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field id="shop-phone" label={t("setup:shop.phone")} optional={t("setup:shop.optional")}>
                  <Input
                    id="shop-phone"
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    value={shop.phone}
                    onChange={(event) => setShop({ ...shop, phone: event.target.value })}
                  />
                </Field>
              </div>
            </fieldset>
          ) : null}

          {step === "owner" ? (
            <fieldset className="flex flex-col gap-4">
              <legend className="text-2xl font-bold">{t("setup:owner.title")}</legend>
              <p className="text-ink-2">{t("setup:owner.hint")}</p>
              <Field id="owner-name" label={t("setup:owner.name")} error={errorOf("ownerName")}>
                <Input
                  id="owner-name"
                  autoFocus
                  dir="auto"
                  value={owner.ownerName}
                  onChange={(event) => setOwner({ ...owner, ownerName: event.target.value })}
                />
              </Field>
              <RadioCards
                legend={t("setup:owner.usePin")}
                name="owner-use-pin"
                value={owner.usePin ? "yes" : "no"}
                onChange={(choice) => setOwner({ ...owner, usePin: choice === "yes" })}
                options={[
                  { value: "yes", label: t("setup:owner.usePinYes") },
                  { value: "no", label: t("setup:owner.usePinNo"), hint: t("setup:owner.usePinNoHint") },
                ]}
              />
              {owner.usePin ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="owner-pin" label={t("setup:owner.pin")} error={errorOf("pin")}>
                    <PinInput
                      id="owner-pin"
                      value={owner.pin}
                      onChange={(pin) => setOwner({ ...owner, pin })}
                    />
                  </Field>
                  <Field
                    id="owner-pin-confirm"
                    label={t("setup:owner.pinConfirm")}
                    error={errorOf("pinConfirm")}
                  >
                    <PinInput
                      id="owner-pin-confirm"
                      value={owner.pinConfirm}
                      onChange={(pinConfirm) => setOwner({ ...owner, pinConfirm })}
                    />
                  </Field>
                </div>
              ) : null}
            </fieldset>
          ) : null}

          {step === "hardware" ? (
            <fieldset className="flex flex-col gap-4">
              <legend className="text-2xl font-bold">{t("setup:hardware.title")}</legend>
              <p className="text-ink-2">{t("setup:hardware.hint")}</p>
              <RadioCards
                legend={t("setup:hardware.printer")}
                name="has-printer"
                value={presence.printer ? "yes" : "no"}
                onChange={(choice) => answerPresence({ ...presence, printer: choice === "yes" })}
                options={[
                  { value: "yes", label: t("common:answers.yes") },
                  { value: "no", label: t("common:answers.no") },
                ]}
              />
              <RadioCards
                legend={t("setup:hardware.drawer")}
                name="has-drawer"
                value={presence.drawer ? "yes" : "no"}
                onChange={(choice) => answerPresence({ ...presence, drawer: choice === "yes" })}
                options={[
                  { value: "yes", label: t("common:answers.yes") },
                  { value: "no", label: t("common:answers.no") },
                ]}
              />
            </fieldset>
          ) : null}

          {step === "printer" ? <PrinterStep printer={printer} onChange={setPrinter} /> : null}
          {step === "scale" ? (
            <ScaleStep config={scaleDraft} onChange={(next) => setScale(next.scale ?? null)} />
          ) : null}
        </Card>

        {/* The free edition, said once on the last step: one quiet line, no extra step. */}
        {step === last ? (
          <p className="text-sm text-ink-2">
            {t("setup:free.note")}{" "}
            <button
              type="button"
              className="inline-flex min-h-11 items-center font-semibold text-info underline focus-visible:outline-3 focus-visible:outline-focus"
              onClick={() => openLink.mutate("dzbuild_register")}
            >
              <bdi dir="ltr">{t("setup:free.link")}</bdi>
            </button>
          </p>
        ) : null}

        {complete.error ? (
          <p role="alert" className="rounded-control bg-danger-soft p-3 text-danger">
            {errorText(complete.error)}
          </p>
        ) : null}
        {saveHardware.error ? (
          <p role="alert" className="rounded-control bg-danger-soft p-3 text-danger">
            {errorText(saveHardware.error)}
          </p>
        ) : null}

        {/* Finding 22: the way on is always in view on a 1024x768 screen (sticky), before the
            other first-screen choices. */}
        <div className="sticky bottom-[var(--osk-inset,0px)] z-10 flex justify-end gap-2 bg-bg py-2">
          {step === "shop" || step === "owner" ? (
            <Button
              variant="outline"
              onClick={goBack}
              shortcut="Escape"
              shortcutLabel={t("common:keys.escape")}
            >
              {t("common:actions.back")}
            </Button>
          ) : null}
          {step === "printer" || step === "scale" ? (
            <Button variant="ghost" disabled={saveHardware.isPending} onClick={skip}>
              {step === "scale"
                ? t("packs:scale.skip")
                : step === last
                  ? t("setup:printer.skip")
                  : t("setup:skip")}
            </Button>
          ) : null}
          <Button
            type="submit"
            variant="primary"
            // a device is saved next to what hardware.json already holds: wait until it is read
            disabled={
              complete.isPending ||
              saveHardware.isPending ||
              // the answers are saved next to what hardware.json already holds: wait for it
              (step === last && hardware.isLoading)
            }
          >
            {step === last ? t("setup:finish") : t("common:actions.next")}
          </Button>
        </div>

        {step === "language" ? <FirstScreenOptions mode={mode} /> : null}
      </form>
    </div>
  );
}

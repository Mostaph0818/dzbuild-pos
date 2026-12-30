import { KeyRound, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { initialSetupLang, rememberSetupLang } from "@/features/setup/setup-lang";
import { markUrl } from "@/lib/brand";
import { LANGS, currentLang, setLanguage } from "@/lib/i18n";
import { useStartTrial } from "@/lib/ipc/license";
import type { LicenseStatus } from "@/lib/ipc/types";
import { useErrorText } from "@/lib/use-error-text";
import { useLang } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { ActivationForm } from "./ActivationForm";
import { DeviceCode } from "./DeviceCode";
import { SellerContact } from "./SellerContact";
import { stateNoticeKey } from "./license-text";

/** The activation overlay: it blocks entry until the one-day trial runs or the app is
 * activated for life. Activate now shows the steps; the trial starts its timer at once. */
export function ActivationScreen({ status }: { status: LicenseStatus }) {
  const { t } = useTranslation();
  const lang = useLang();
  const errorText = useErrorText();
  const startTrial = useStartTrial();
  const [showSteps, setShowSteps] = useState(!status.trialAvailable);
  useEffect(() => {
    const wanted = initialSetupLang();
    if (wanted !== currentLang()) void setLanguage(wanted);
  }, []);
  const notice = stateNoticeKey(status);
  return (
    <div className="min-h-dvh bg-bg px-4 pt-8 pb-[calc(2rem+var(--osk-inset,0px))] text-ink">
      <main className="mx-auto flex max-w-2xl flex-col gap-6">
        <header className="flex flex-wrap items-center gap-3">
          <img src={markUrl} alt="" className="size-12" />
          <h1 className="min-w-0 flex-1 text-3xl font-bold">{t("license:activation.title")}</h1>
          <div role="group" aria-label={t("license:activation.language")} className="flex gap-2">
            {LANGS.map((option) => (
              <Button
                key={option}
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
        </header>
        <p className="text-lg font-semibold">{t("license:activation.payOnce")}</p>
        <p className="text-ink-2">{t("license:activation.intro")}</p>
        {notice ? (
          <p role="alert" className="rounded-control border border-warn bg-warn-soft p-3 text-ink">
            {t(notice, { code: status.previousDevice ?? "" })}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button size="lg" variant="primary" onClick={() => setShowSteps(true)}>
            <KeyRound aria-hidden />
            {t("license:activation.activateNow")}
          </Button>
          {status.trialAvailable ? (
            <Button
              size="lg"
              variant="outline"
              disabled={startTrial.isPending}
              onClick={() => startTrial.mutate()}
            >
              <Timer aria-hidden />
              {t("license:activation.trial")}
            </Button>
          ) : null}
        </div>
        {startTrial.error ? (
          <p role="alert" className="text-danger">
            {errorText(startTrial.error)}
          </p>
        ) : null}
        {showSteps ? (
          <>
            <Card>
              <h2 className="text-xl font-bold">{t("license:activation.step1")}</h2>
              <DeviceCode status={status} />
              <p className="text-ink-2">{t("license:activation.stepSend")}</p>
              <SellerContact seller={status.seller} />
            </Card>
            <Card>
              <h2 className="text-xl font-bold">{t("license:activation.step2")}</h2>
              <ActivationForm />
            </Card>
          </>
        ) : null}
      </main>
    </div>
  );
}

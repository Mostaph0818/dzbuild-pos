import { Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import type { LicenseStatus } from "@/lib/ipc/types";
import { useErrorText } from "@/lib/use-error-text";

/** This PC's 16-symbol code, grouped by four; clicking it copies it. The QR opens the
 * owner's Instagram, where the code is sent to get the activation code. */
export function DeviceCode({ status }: { status: LicenseStatus }) {
  const { t } = useTranslation();
  const errorText = useErrorText();
  const raw = status.deviceCode?.replace(/^DZPOS-/, "").replaceAll("-", "") ?? "";
  if (!raw) return null;
  const code = raw.replace(/(.{4})(?=.)/g, "$1-");
  const copy = () => {
    navigator.clipboard
      .writeText(code)
      .then(() => toast.success(t("license:device.copied")))
      .catch((error: unknown) => toast.error(errorText(error)));
  };
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <p className="font-semibold">{t("license:device.label")}</p>
        <button
          type="button"
          dir="ltr"
          data-testid="device-code"
          title={t("license:device.copy")}
          onClick={copy}
          className="text-start text-[2rem] leading-tight font-bold break-words tabular-nums select-all"
        >
          {code}
        </button>
        <div>
          <Button variant="outline" onClick={copy}>
            <Copy aria-hidden />
            {t("license:device.copy")}
          </Button>
        </div>
      </div>
      {status.qr ? (
        <div className="flex flex-col items-center gap-2">
          <QrCode matrix={status.qr} size={160} label={t("license:device.qr")} />
          <p className="max-w-48 text-center text-sm text-ink-2">{t("license:activation.scan")}</p>
        </div>
      ) : null}
    </div>
  );
}

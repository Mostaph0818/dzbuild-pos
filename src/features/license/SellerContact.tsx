import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useOpenLink } from "@/lib/ipc/app";
import type { LicenseSeller } from "@/lib/ipc/types";

/** The app owner on Instagram: send the 16-symbol code there to get the activation code. */
export function SellerContact({ seller }: { seller: LicenseSeller }) {
  const { t } = useTranslation();
  const open = useOpenLink();
  return (
    <div className="flex flex-col items-start gap-2">
      <p className="font-semibold">{t("license:seller.title")}</p>
      <Button variant="outline" onClick={() => open.mutate("owner_instagram")}>
        <bdi dir="ltr">Instagram · @mizan__pos</bdi>
      </Button>
      <bdi dir="ltr" className="text-sm break-all text-ink-2">
        {seller.url}
      </bdi>
    </div>
  );
}

import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";
import { toast } from "sonner";
import { useLogout } from "@/lib/ipc/auth";
import { useAutoLockMinutes } from "@/lib/ipc/settings";
import type { Session } from "@/lib/ipc/types";
import { useIdleLock } from "@/lib/use-idle-lock";
import { useApplyLanguage } from "@/lib/use-language";
import { DriverPrintFallback } from "./DriverPrintFallback";
import { LanWatch } from "./LanWatch";
import { PrintFailures } from "./PrintFailures";

/** Everything a signed-in screen needs, the full-window sale screen included: the user's
 * language, the idle lock, the toasts of receipts that did not print (and the page print of a
 * receipt on a printer that only takes pages, HW-002) and the shop network's status
 * (a till's screens follow the main PC's data). */
export function SessionFrame({ session }: { session: Session }) {
  const { t } = useTranslation();
  useApplyLanguage(session.lang);
  const autoLock = useAutoLockMinutes(true);
  const { mutate: logout } = useLogout();
  const lock = useCallback(() => {
    toast(t("auth:login.idleLocked"));
    logout();
  }, [logout, t]);
  useIdleLock(autoLock, lock);
  return (
    <>
      <PrintFailures />
      <DriverPrintFallback />
      <LanWatch />
      <Outlet />
    </>
  );
}

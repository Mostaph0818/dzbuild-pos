import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";
import { markUrl } from "@/lib/brand";
import { usePackState } from "@/lib/ipc/pack-state";
import type { Session } from "@/lib/ipc/types";
import { cn } from "@/lib/utils";
import { visibleItems } from "./nav";

/** Start-side rail, 96 px; 56 px icons-only under 1100 px (spec §10.5). A pack's screen shows
 * while its module is on. */
export function NavRail({ session }: { session: Session }) {
  const { t } = useTranslation();
  const modules = usePackState().data?.modules ?? [];
  return (
    <nav
      aria-label={t("nav:mainMenu")}
      className="flex w-24 shrink-0 flex-col gap-1 overflow-y-auto border-e border-line bg-surface p-2 max-[1100px]:w-14"
    >
      <img src={markUrl} alt="" className="mx-auto mb-2 size-10" />
      {visibleItems(session, modules).map((item) => {
        const label = t(item.labelKey);
        return (
          <NavLink
            key={item.path}
            to={item.path}
            title={label}
            className={({ isActive }) =>
              cn(
                "relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-control px-1 text-center text-sm font-semibold",
                isActive ? "bg-brand-soft text-ink" : "text-ink-2 hover:bg-surface-2",
              )
            }
          >
            {/* a pack's icon arrives with its chunk: its place is kept meanwhile */}
            <Suspense fallback={<span aria-hidden className="size-6" />}>
              <item.icon aria-hidden className="size-6" />
            </Suspense>
            <span className="max-[1100px]:sr-only">{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

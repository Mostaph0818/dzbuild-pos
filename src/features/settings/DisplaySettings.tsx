import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RadioCards } from "@/components/radio-cards";
import { Splash } from "@/components/splash";
import { Card } from "@/components/ui/card";
import { useDisplay, useSetDisplay } from "@/lib/ipc/display";
import type { DisplayPrefs, TextSize } from "@/lib/ipc/types";
import { Button } from "@/components/ui/button";
import {
  COLOR_PRESETS,
  COLOR_TOKENS,
  currentColor,
  readColors,
  readProductTiles,
  saveColors,
  saveProductTiles,
  type ColorPalette,
} from "@/lib/theme";
import { useErrorText } from "@/lib/use-error-text";

const TEXT_SIZES: readonly TextSize[] = ["normal", "large", "larger"];

/** Réglages › Affichage (UX-009): light mode for a slow PC, the text size and the on-screen
 * keyboard. This PC's choices (`local.json`), applied to the whole window at once. */
export function DisplaySettings() {
  const { t } = useTranslation();
  const errorText = useErrorText();
  const display = useDisplay();
  const set = useSetDisplay();
  const [colors, setColors] = useState<ColorPalette>(readColors);
  const [tiles, setTiles] = useState(readProductTiles);
  const updateColors = (next: ColorPalette) => {
    setColors(next);
    saveColors(next);
  };
  if (display.error) {
    return (
      <p role="alert" className="text-danger">
        {errorText(display.error)}
      </p>
    );
  }
  const current = display.data;
  if (!current) return <Splash inline />;
  const change = (patch: Partial<DisplayPrefs>) => set.mutate({ ...current, ...patch });
  return (
    <Card aria-labelledby="display-title">
      <h2 id="display-title" className="text-xl font-bold">
        {t("settings:sections.display")}
      </h2>
      <div className="flex flex-col gap-1">
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            role="switch"
            aria-describedby="display-light-hint"
            className="size-6 accent-brand"
            checked={current.lightMode}
            onChange={(event) => change({ lightMode: event.target.checked })}
          />
          <span>{t("settings:display.light")}</span>
        </label>
        <p id="display-light-hint" className="ps-9 text-sm text-ink-2">
          {t("settings:display.lightHint")}
        </p>
      </div>
      <RadioCards<TextSize>
        legend={t("settings:display.textSize")}
        name="display-text-size"
        value={current.textSize}
        onChange={(textSize) => change({ textSize })}
        options={TEXT_SIZES.map((size) => ({ value: size, label: t(`settings:display.${size}`) }))}
      />
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          role="switch"
          className="size-6 accent-brand"
          checked={current.onscreenKeyboard}
          onChange={(event) => change({ onscreenKeyboard: event.target.checked })}
        />
        <span>{t("settings:display.osk")}</span>
      </label>
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          role="switch"
          className="size-6 accent-brand"
          checked={tiles}
          onChange={(event) => {
            setTiles(event.target.checked);
            saveProductTiles(event.target.checked);
          }}
        />
        <span>{t("settings:display.productTiles")}</span>
      </label>
      <div className="flex flex-col gap-2">
        <h3 className="font-bold">{t("settings:display.colors")}</h3>
        <p className="text-sm text-ink-2">{t("settings:display.colorsHint")}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("settings:display.presets")}>
          {COLOR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => updateColors({ ...preset.palette })}
              className="flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-3 font-semibold hover:border-brand"
            >
              <span aria-hidden className="flex overflow-hidden rounded-full border border-line">
                {[preset.palette.bg, preset.palette.brand, preset.palette.ink, preset.palette["chart-1"]].map(
                  (color, index) => (
                    <span key={index} className="size-4" style={{ backgroundColor: color }} />
                  ),
                )}
              </span>
              {t(`settings:display.preset.${preset.id}`)}
            </button>
          ))}
          <Button variant="outline" onClick={() => updateColors({})}>
            {t("settings:display.resetColors")}
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2 max-[1100px]:grid-cols-1">
          {COLOR_TOKENS.map((token) => (
            <label
              key={token}
              className="flex min-h-11 items-center justify-between gap-3 rounded-control border border-line px-3"
            >
              <span>{t(`settings:display.color.${token}`)}</span>
              <input
                type="color"
                aria-label={t(`settings:display.color.${token}`)}
                className="h-9 w-14 cursor-pointer rounded-control border border-line bg-surface"
                value={colors[token] ?? currentColor(token)}
                onChange={(event) => updateColors({ ...colors, [token]: event.target.value })}
              />
            </label>
          ))}
        </div>
      </div>
      <p className="text-sm text-ink-2">{t("settings:display.thisPc")}</p>
      {set.error ? (
        <p role="alert" className="text-danger">
          {errorText(set.error)}
        </p>
      ) : null}
    </Card>
  );
}

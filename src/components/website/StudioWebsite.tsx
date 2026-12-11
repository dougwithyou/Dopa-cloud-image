import { paletteStyle } from "@/lib/website/palettes";
import { websiteFontClasses } from "@/lib/website/fonts";
import type { WebsiteView } from "@/lib/website/server";
import type { Translator } from "@/lib/public-i18n/core";
import { DocumentalTemplate } from "./DocumentalTemplate";
import { EditorialTemplate } from "./EditorialTemplate";
import { RetratoTemplate } from "./RetratoTemplate";

/** Sitio web del estudio con su plantilla, paleta y tipografías. */
export function StudioWebsite({ view, t, preview }: { view: WebsiteView; t: Translator; preview?: boolean }) {
  const Template = view.template === "documental" ? DocumentalTemplate : view.template === "retrato" ? RetratoTemplate : EditorialTemplate;
  return (
    <div className={`${websiteFontClasses} antialiased`} style={paletteStyle(view.palette)}>
      <Template view={view} t={t} preview={preview} />
    </div>
  );
}

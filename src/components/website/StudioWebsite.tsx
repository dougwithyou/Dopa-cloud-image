import type { ComponentType } from "react";
import { paletteStyle } from "@/lib/website/palettes";
import { templateFontClasses } from "@/lib/template-fonts";
import { fontOverrides } from "@/lib/website/fonts";
import type { WebsiteTemplate } from "@/lib/website/content";
import type { WebsiteView } from "@/lib/website/server";
import type { Translator } from "@/lib/public-i18n/core";
import type { TemplateProps } from "./shared";
import { BioTemplate } from "./BioTemplate";
import { ClasicaTemplate } from "./ClasicaTemplate";
import { DocumentalTemplate } from "./DocumentalTemplate";
import { EditorialTemplate } from "./EditorialTemplate";
import { GaleriaTemplate } from "./GaleriaTemplate";
import { RetratoTemplate } from "./RetratoTemplate";
import { RomanticaTemplate } from "./RomanticaTemplate";
import { SolTemplate } from "./SolTemplate";
import { TarjetasTemplate } from "./TarjetasTemplate";
import { TirasTemplate } from "./TirasTemplate";
import { RevistaTemplate } from "./RevistaTemplate";

const TEMPLATES: Record<WebsiteTemplate, ComponentType<TemplateProps>> = {
  editorial: EditorialTemplate,
  documental: DocumentalTemplate,
  retrato: RetratoTemplate,
  galeria: GaleriaTemplate,
  bio: BioTemplate,
  tarjetas: TarjetasTemplate,
  clasica: ClasicaTemplate,
  romantica: RomanticaTemplate,
  sol: SolTemplate,
  tiras: TirasTemplate,
  revista: RevistaTemplate,
};

/** Sitio web del estudio con su plantilla, paleta y tipografías (las de la plantilla o las elegidas). */
export function StudioWebsite({ view, t, preview }: { view: WebsiteView; t: Translator; preview?: boolean }) {
  const Template = TEMPLATES[view.template] ?? EditorialTemplate;
  const fonts = fontOverrides(view.content.fonts);
  return (
    <div className={`${templateFontClasses} antialiased`} style={paletteStyle(view.palette)}>
      {/* Cada plantilla con sus fuentes de Google (variables --font-w-* en globals.css). */}
      <div className={`wtpl wtpl-${view.template}`} style={fonts.style} {...fonts.attrs}>
        <Template view={view} t={t} preview={preview} />
      </div>
    </div>
  );
}

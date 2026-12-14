import { getThemePreset, type LandingPageTheme } from './theme.ts';

/** Ícono de la plantilla (lo dibuja la interfaz). */
export type TemplateIcon = 'camera' | 'heart' | 'users' | 'crown' | 'cap' | 'baby' | 'gem' | 'tree' | 'image';

// Bilingual starter copy dropped into a new draft so a seasonal template
// reads as finished before the admin edits it. The emphasized word goes
// between double asterisks (it shows in the accent color).
export type TemplateStarterCopy = {
  eyebrow_en: string;
  eyebrow_es: string;
  headline_en: string;
  headline_es: string;
  subheadline_en: string;
  subheadline_es: string;
  gallery_heading_en: string;
  gallery_heading_es: string;
  closer_heading_en: string;
  closer_heading_es: string;
  closer_body_en: string;
  closer_body_es: string;
};

/**
 * Cómo reserva el cliente desde la portada: fechas próximas, barra con el
 * precio, lo que incluye, paquetes, horarios, pasos, calendario o cupos.
 */
export type BookingStyle = 'dates' | 'bar' | 'included' | 'packages' | 'times' | 'steps' | 'calendar' | 'spots' | 'cta';

/** Fondo de la portada: claro, oscuro liso o la foto completa. */
export type HeroTone = 'light' | 'dark' | 'photo';

/** Textos y fotos de ejemplo (de Pexels, nunca de un fotógrafo) para la vista previa. */
export type TemplateSample = {
  photos: string[];
  headline: { es: string; en: string };
  sub: { es: string; en: string };
  eyebrow: { es: string; en: string };
  price: number;
};

export type TemplateOption = {
  value: string;
  label: string;
  icon: TemplateIcon;
  // Two brand colors used to render the preview card's gradient swatch.
  swatch: [string, string];
  /** Paleta que se aplica al elegirla (el fotógrafo la puede cambiar). */
  theme?: LandingPageTheme;
  // Optional decorative layer the public landing page renders on top.
  decoration?: 'snow';
  starterCopy?: TemplateStarterCopy;
  /** Tipografías de Google (títulos · texto). */
  fonts: [string, string];
  booking: BookingStyle;
  tone: HeroTone;
  sample: TemplateSample;
};

const S = '/template-samples';

export const TEMPLATE_OPTIONS: TemplateOption[] = [
  {
    value: 'general',
    label: 'General',
    icon: 'camera',
    swatch: ['#1f3a5f', '#f5f7fa'],
    theme: getThemePreset('Ink Blue')?.colors,
    fonts: ['Manrope', 'Inter'],
    booking: 'dates',
    tone: 'light',
    sample: {
      photos: [`${S}/portrait.webp`, `${S}/mom-son.webp`, `${S}/family-autumn.webp`],
      eyebrow: { es: 'Sesión de retrato', en: 'Portrait session' },
      headline: { es: 'Fotos que se sienten **naturales**', en: 'Photos that feel **natural**' },
      sub: { es: '45 minutos, 25 fotos editadas y la galería lista en una semana.', en: '45 minutes, 25 edited photos and your gallery ready in a week.' },
      price: 350,
    },
  },
  {
    value: 'couples',
    label: 'Couples',
    icon: 'heart',
    swatch: ['#2a1218', '#7a2436'],
    theme: getThemePreset('Wine Rose')?.colors,
    fonts: ['Gloock', 'Karla'],
    booking: 'bar',
    tone: 'photo',
    sample: {
      photos: [`${S}/couple.webp`, `${S}/engagement.webp`, `${S}/family-autumn.webp`],
      eyebrow: { es: 'Sesión de pareja', en: 'Couples session' },
      headline: { es: 'Ustedes dos, **sin poses**', en: 'Just you two, **no posing**' },
      sub: { es: 'Una caminata de 45 minutos al atardecer, con 30 fotos editadas.', en: 'A 45-minute sunset walk, with 30 edited photos.' },
      price: 290,
    },
  },
  {
    value: 'family',
    label: 'Family',
    icon: 'users',
    swatch: ['#3d5a2a', '#f8f4ec'],
    theme: getThemePreset('Moss Cream')?.colors,
    fonts: ['Young Serif', 'Nunito'],
    booking: 'included',
    tone: 'light',
    sample: {
      photos: [`${S}/family-autumn.webp`, `${S}/mom-son.webp`, `${S}/maternity.webp`],
      eyebrow: { es: 'Sesión familiar', en: 'Family session' },
      headline: { es: 'Tu familia, en su mejor **luz**', en: 'Your family, in its best **light**' },
      sub: { es: 'Una sesión relajada al aire libre, pensada para que los niños jueguen.', en: 'A relaxed outdoor session, made for kids to play.' },
      price: 350,
    },
  },
  {
    value: 'quinceanera',
    label: 'Quinceañera',
    icon: 'crown',
    swatch: ['#7a1f5a', '#fdf3f7'],
    theme: getThemePreset('Fuchsia')?.colors,
    fonts: ['Prata', 'Mulish'],
    booking: 'packages',
    tone: 'light',
    sample: {
      photos: [`${S}/quince.webp`, `${S}/portrait.webp`, `${S}/couple.webp`],
      eyebrow: { es: 'Sesión de quinceañera', en: 'Quinceañera session' },
      headline: { es: 'Tus quince, **para siempre**', en: 'Your quince, **forever**' },
      sub: { es: 'Sesión previa en jardín o estudio, con cambio de vestuario.', en: 'A garden or studio session, with an outfit change.' },
      price: 450,
    },
  },
  {
    value: 'senior',
    label: 'Senior',
    icon: 'cap',
    swatch: ['#15171a', '#d4f06b'],
    theme: getThemePreset('Lime Night')?.colors,
    fonts: ['Bebas Neue', 'Barlow'],
    booking: 'times',
    tone: 'dark',
    sample: {
      photos: [`${S}/senior.webp`, `${S}/portrait.webp`, `${S}/couple.webp`],
      eyebrow: { es: 'Clase 2027', en: 'Class of 2027' },
      headline: { es: 'Tu último año, **a tu estilo**', en: 'Your senior year, **your way**' },
      sub: { es: 'Dos lugares, dos cambios de ropa y 40 fotos editadas.', en: 'Two locations, two outfits and 40 edited photos.' },
      price: 380,
    },
  },
  {
    value: 'newborn',
    label: 'Newborn',
    icon: 'baby',
    swatch: ['#3f5a46', '#f6f8f4'],
    theme: getThemePreset('Sage')?.colors,
    fonts: ['Fredoka', 'Nunito Sans'],
    booking: 'steps',
    tone: 'light',
    sample: {
      photos: [`${S}/newborn.webp`, `${S}/maternity.webp`, `${S}/mom-son.webp`],
      eyebrow: { es: 'Recién nacido', en: 'Newborn' },
      headline: { es: 'Los primeros días, **con calma**', en: 'The first days, **gently**' },
      sub: { es: 'Sesión en casa, sin prisas, con 30 fotos editadas.', en: 'An unhurried in-home session, with 30 edited photos.' },
      price: 420,
    },
  },
  {
    value: 'engagement',
    label: 'Engagement',
    icon: 'gem',
    swatch: ['#8a6a2e', '#fbf8f2'],
    theme: getThemePreset('Champagne Gold')?.colors,
    fonts: ['Cinzel', 'Figtree'],
    booking: 'calendar',
    tone: 'light',
    sample: {
      photos: [`${S}/engagement.webp`, `${S}/couple.webp`, `${S}/portrait.webp`],
      eyebrow: { es: 'Compromiso', en: 'Engagement' },
      headline: { es: 'Dijeron que **sí**', en: 'They said **yes**' },
      sub: { es: 'Una hora en el lugar que elijan y 50 fotos editadas.', en: 'One hour at a place you choose and 50 edited photos.' },
      price: 420,
    },
  },
  {
    value: 'christmas',
    label: 'Christmas',
    icon: 'tree',
    swatch: ['#173527', '#c8323a'],
    theme: getThemePreset('Pine Red')?.colors,
    fonts: ['Gelasio', 'Outfit'],
    booking: 'spots',
    tone: 'dark',
    sample: {
      photos: [`${S}/christmas.webp`, `${S}/family-autumn.webp`, `${S}/mom-son.webp`],
      eyebrow: { es: 'Mini sesiones navideñas', en: 'Christmas mini sessions' },
      headline: { es: 'Este año, guarda la **magia**', en: 'This year, keep the **magic**' },
      sub: { es: '20 minutos en set navideño, 10 fotos editadas.', en: '20 minutes on a holiday set, 10 edited photos.' },
      price: 150,
    },
    starterCopy: {
      eyebrow_en: 'Christmas Sessions',
      eyebrow_es: 'Sesiones de Navidad',
      headline_en: 'This year, keep the **magic**.',
      headline_es: 'Este año, guarda la **magia**.',
      subheadline_en:
        'Cozy holiday portraits for families, couples and little ones — styled sets, warm lights and photos ready for your Christmas cards.',
      subheadline_es:
        'Retratos navideños para familias, parejas y peques — sets decorados, luces cálidas y fotos listas para tus tarjetas de Navidad.',
      gallery_heading_en: 'Moments by the **tree**',
      gallery_heading_es: 'Momentos junto al **árbol**',
      closer_heading_en: 'Spots fill up before **December**',
      closer_heading_es: 'Los cupos se agotan antes de **diciembre**',
      closer_body_en: 'Holiday dates are limited. Pick your time and secure it with your deposit.',
      closer_body_es: 'Las fechas navideñas son limitadas. Elige tu horario y apártalo con tu depósito.',
    },
  },
  {
    value: 'classic',
    label: 'Full photo',
    icon: 'image',
    swatch: ['#1c1b19', '#f6c873'],
    theme: getThemePreset('Warm Light')?.colors,
    fonts: ['Plus Jakarta Sans', 'Plus Jakarta Sans'],
    booking: 'cta',
    tone: 'photo',
    sample: {
      photos: [`${S}/family-autumn.webp`, `${S}/mom-son.webp`, `${S}/maternity.webp`],
      eyebrow: { es: 'Sesión familiar de otoño', en: 'Fall family session' },
      headline: { es: 'Tu familia, en su mejor **luz**', en: 'Your family, in its best **light**' },
      sub: { es: 'Una sesión relajada de 45 minutos al aire libre, con 25 fotos editadas.', en: 'A relaxed 45-minute outdoor session, with 25 edited photos.' },
      price: 350,
    },
  },
];

export function getTemplate(value: string | null | undefined): TemplateOption | undefined {
  return TEMPLATE_OPTIONS.find((opt) => opt.value === value);
}

/** La plantilla de una página (las desconocidas se ven como General). */
export function templateOf(value: string | null | undefined): TemplateOption {
  return getTemplate(value) ?? TEMPLATE_OPTIONS[0];
}

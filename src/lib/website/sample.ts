// Sitio de muestra para las vistas previas de plantillas: fotos de ejemplo
// (Pexels, en /template-samples) y textos genéricos, con el logo del fotógrafo.
// Nunca usa fotos del estudio ni de sus clientes.
import { getWebsitePalette } from "./palettes.ts";
import { withFontsOverride, type WebsiteContent, type WebsiteFontsOverride, type WebsiteTemplate } from "./content.ts";
import type { WebsiteView } from "./server.ts";

const S = (name: string) => `/template-samples/${name}.webp`;
const img = (name: string, y = 40) => ({ u: S(name), x: 50, y });
const bi = (es: string, en: string) => ({ es, en });

/** Fotos de muestra con su tamaño (para el mosaico). */
const PHOTOS: Record<string, [number, number]> = {
  portrait: [1000, 1500],
  couple: [1000, 1500],
  "family-autumn": [1000, 666],
  "mom-son": [1000, 1500],
  newborn: [1000, 668],
  quince: [1000, 1250],
  senior: [1000, 1500],
  engagement: [1000, 666],
  maternity: [1000, 1500],
  christmas: [1000, 666],
};

const SAMPLE_CONTENT: WebsiteContent = {
  fonts: { heading: "", body: "" },
  hero: {
    eyebrow: bi("Fotografía de retrato y familia", "Portrait & family photography"),
    title: bi("Fotos que se sienten **como ustedes**", "Photos that feel **like you**"),
    lead: bi(
      "Sesiones tranquilas, luz natural y fotos que vas a querer imprimir.",
      "Relaxed sessions, natural light and photos you'll want to print.",
    ),
    images: [img("couple", 35), img("family-autumn"), img("portrait", 30)],
  },
  about: {
    show: true,
    heading: bi("Hola, soy tu fotógrafa", "Hi, I'm your photographer"),
    body: bi(
      "Llevo años fotografiando familias, parejas y momentos importantes. Te guío en cada pose para que solo te preocupes por disfrutar.",
      "I've spent years photographing families, couples and big moments. I guide every pose so all you have to do is enjoy it.",
    ),
    image: img("mom-son", 30),
    stats: [
      { value: "+400", label: bi("sesiones", "sessions") },
      { value: "8", label: bi("años", "years") },
      { value: "5★", label: bi("reseñas", "reviews") },
    ],
  },
  sessions: {
    show: true,
    heading: bi("Sesiones", "Sessions"),
    lead: bi("Elige la tuya y reserva la fecha en línea.", "Pick yours and book the date online."),
  },
  portfolio: { show: true, heading: bi("Portafolio", "Portfolio"), lead: bi("", "") },
  testimonials: {
    show: true,
    heading: bi("Lo que dicen", "Kind words"),
    items: [
      { name: "Ana & Luis", quote: bi("Nos sentimos cómodos desde el primer minuto.", "We felt at ease from the very first minute.") },
      { name: "Familia Ortiz", quote: bi("Las fotos quedaron preciosas y llegaron rapidísimo.", "The photos were beautiful and arrived so fast.") },
      { name: "Camila", quote: bi("Mi sesión de quince fue un sueño.", "My quince session was a dream.") },
    ],
  },
  contact: {
    show: true,
    heading: bi("¿Hablamos de tu sesión?", "Shall we plan your session?"),
    body: bi("Escríbeme y te respondo el mismo día.", "Write to me and I'll reply the same day."),
  },
  faq: {
    show: true,
    heading: bi("Preguntas frecuentes", "FAQ"),
    items: [
      { q: bi("¿Cuándo recibo mis fotos?", "When do I get my photos?"), a: bi("En unas dos semanas, en una galería privada.", "In about two weeks, in a private gallery.") },
      { q: bi("¿Qué me pongo?", "What should I wear?"), a: bi("Te mando una guía de vestuario al reservar.", "You'll get a styling guide when you book.") },
    ],
  },
};

/** Vista completa del sitio de muestra para una plantilla. */
export function sampleWebsiteView(
  template: WebsiteTemplate,
  locale: "es" | "en",
  studio: { slug: string; name: string; logoUrl: string | null; logoDarkUrl: string | null },
  palette?: string | null,
  fonts?: WebsiteFontsOverride,
): WebsiteView {
  const es = locale === "es";
  const session = (slug: string, photo: string, es1: string, en1: string, esS: string, enS: string, price: string) => ({
    slug,
    title: es ? es1 : en1,
    eyebrow: null,
    summary: es ? esS : enS,
    image: { src: S(photo), position: "50% 35%" },
    price,
    people: 4,
  });
  const photo = (name: string) => ({ id: `sample-${name}`, thumbUrl: S(name), previewUrl: S(name), width: PHOTOS[name][0], height: PHOTOS[name][1] });
  return {
    template,
    palette: getWebsitePalette(palette, template),
    content: withFontsOverride(SAMPLE_CONTENT, fonts),
    locale,
    studio,
    image: (i) => (i?.u ? { src: i.u, position: `${i.x}% ${i.y}%` } : null),
    sessions: [
      session("familia", "family-autumn", "Familia", "Family", "Una hora al aire libre, con todos.", "An hour outdoors, everyone together.", "$250"),
      session("parejas", "couple", "Parejas", "Couples", "Para celebrar lo suyo, sin poses rígidas.", "Celebrate the two of you, no stiff poses.", "$220"),
      session("quince", "quince", "Quinceañera", "Quinceañera", "Jardín o estudio, con cambio de vestuario.", "Garden or studio, with an outfit change.", "$450"),
    ],
    portfolio: [
      { id: "s-fam", title: es ? "Familia" : "Family", slug: "familia", photos: ["family-autumn", "mom-son", "christmas"].map(photo) },
      { id: "s-cou", title: es ? "Parejas" : "Couples", slug: "parejas", photos: ["couple", "engagement", "maternity"].map(photo) },
      { id: "s-por", title: es ? "Retratos" : "Portraits", slug: "retratos", photos: ["portrait", "senior", "quince", "newborn"].map(photo) },
    ],
    contacts: [
      { kind: "instagram", href: "#", label: "@tuestudio" },
      { kind: "whatsapp", href: "#", label: "WhatsApp" },
      { kind: "email", href: "#", label: es ? "Correo" : "Email" },
    ],
    contactForm: true,
    formSource: template === "bio" ? "bio" : "website",
  };
}

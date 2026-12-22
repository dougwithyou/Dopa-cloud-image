import {
  Barlow,
  Bebas_Neue,
  Bodoni_Moda,
  Bricolage_Grotesque,
  Cinzel,
  Cormorant_Garamond,
  EB_Garamond,
  Figtree,
  Fraunces,
  Fredoka,
  Gelasio,
  Gloock,
  Instrument_Serif,
  Inter,
  Inter_Tight,
  Jost,
  Karla,
  Manrope,
  Montserrat,
  Mulish,
  Newsreader,
  Nunito,
  Nunito_Sans,
  Outfit,
  Pinyon_Script,
  Plus_Jakarta_Sans,
  Prata,
  Sora,
  Space_Grotesk,
  Work_Sans,
  Young_Serif,
} from "next/font/google";

/*
 * Tipografías de Google de cada plantilla (páginas de reserva, sitio web y
 * bio-site). Cada una deja su variable CSS (--tf-*); la plantilla elige las
 * suyas en globals.css. Sin precarga: el navegador solo descarga las que la
 * página usa de verdad.
 */
const manrope = Manrope({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-manrope" });
const inter = Inter({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-inter" });
const gloock = Gloock({ subsets: ["latin"], display: "swap", preload: false, weight: "400", variable: "--tf-gloock" });
const karla = Karla({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-karla" });
const youngSerif = Young_Serif({ subsets: ["latin"], display: "swap", preload: false, weight: "400", variable: "--tf-young-serif" });
const nunito = Nunito({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-nunito" });
const prata = Prata({ subsets: ["latin"], display: "swap", preload: false, weight: "400", variable: "--tf-prata" });
const mulish = Mulish({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-mulish" });
const bebas = Bebas_Neue({ subsets: ["latin"], display: "swap", preload: false, weight: "400", variable: "--tf-bebas" });
const barlow = Barlow({ subsets: ["latin"], display: "swap", preload: false, weight: ["400", "500", "600", "700"], variable: "--tf-barlow" });
const fredoka = Fredoka({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-fredoka" });
const nunitoSans = Nunito_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-nunito-sans" });
const cinzel = Cinzel({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-cinzel" });
const figtree = Figtree({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-figtree" });
const gelasio = Gelasio({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-gelasio" });
const outfit = Outfit({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-outfit" });
const fraunces = Fraunces({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-fraunces" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-space-grotesk" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], display: "swap", preload: false, weight: ["400", "500", "600", "700"], style: ["normal", "italic"], variable: "--tf-cormorant" });
const montserrat = Montserrat({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-montserrat" });
const bodoni = Bodoni_Moda({ subsets: ["latin"], display: "swap", preload: false, style: ["normal", "italic"], variable: "--tf-bodoni" });
const jost = Jost({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-jost" });
const ebGaramond = EB_Garamond({ subsets: ["latin"], display: "swap", preload: false, style: ["normal", "italic"], variable: "--tf-eb-garamond" });
const workSans = Work_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-work-sans" });
const newsreader = Newsreader({ subsets: ["latin"], display: "swap", preload: false, style: ["normal", "italic"], variable: "--tf-newsreader" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], display: "swap", preload: false, axes: ["wdth"], variable: "--tf-bricolage" });
const instrumentSerif = Instrument_Serif({ subsets: ["latin"], display: "swap", preload: false, weight: "400", style: ["normal", "italic"], variable: "--tf-instrument-serif" });
const sora = Sora({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-sora" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--tf-jakarta" });
/** Nombre del estudio cuando no hay logo, títulos de la plantilla "Tiras" y selector de fuentes. */
const interTight = Inter_Tight({ subsets: ["latin"], display: "swap", preload: false, weight: ["400", "500", "600", "700", "800"], variable: "--tf-inter-tight" });
/** Firma y acentos en cursiva (plantillas "Tiras" y "Revista"). */
const pinyon = Pinyon_Script({ subsets: ["latin"], display: "swap", preload: false, weight: "400", variable: "--tf-pinyon" });

export const templateFontClasses = [
  manrope,
  inter,
  gloock,
  karla,
  youngSerif,
  nunito,
  prata,
  mulish,
  bebas,
  barlow,
  fredoka,
  nunitoSans,
  cinzel,
  figtree,
  gelasio,
  outfit,
  fraunces,
  spaceGrotesk,
  cormorant,
  montserrat,
  bodoni,
  jost,
  ebGaramond,
  workSans,
  newsreader,
  bricolage,
  instrumentSerif,
  sora,
  jakarta,
  interTight,
  pinyon,
]
  .map((f) => f.variable)
  .join(" ");

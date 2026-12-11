import { Archivo, IBM_Plex_Mono, Instrument_Serif, Inter_Tight, Jura, Newsreader } from "next/font/google";

/** Tipografías de las plantillas del sitio web (solo se cargan en el sitio). */
const sans = Inter_Tight({ weight: ["300", "400", "500", "600"], subsets: ["latin"], variable: "--font-w-sans", display: "swap" });
const mono = IBM_Plex_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-w-mono", display: "swap" });
const display = Jura({ weight: ["300", "400", "500"], subsets: ["latin"], variable: "--font-w-display", display: "swap" });

const serif = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--font-w-serif", display: "swap" });
const textSerif = Newsreader({ style: ["normal", "italic"], subsets: ["latin"], variable: "--font-w-text-serif", display: "swap" });
const heavy = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-w-heavy", display: "swap" });

export const websiteFontClasses = `${sans.variable} ${mono.variable} ${display.variable} ${serif.variable} ${textSerif.variable} ${heavy.variable}`;

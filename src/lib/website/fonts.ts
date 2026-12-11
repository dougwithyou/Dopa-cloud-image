import { IBM_Plex_Mono, Inter_Tight, Jura } from "next/font/google";

/** Tipografías de las plantillas del sitio web (solo se cargan en el sitio). */
const sans = Inter_Tight({ weight: ["300", "400", "500", "600"], subsets: ["latin"], variable: "--font-w-sans", display: "swap" });
const mono = IBM_Plex_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-w-mono", display: "swap" });
const display = Jura({ weight: ["300", "400", "500"], subsets: ["latin"], variable: "--font-w-display", display: "swap" });

export const websiteFontClasses = `${sans.variable} ${mono.variable} ${display.variable}`;

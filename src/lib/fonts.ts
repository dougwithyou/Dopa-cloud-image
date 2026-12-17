import { Inter_Tight, Roboto_Flex } from "next/font/google";

/**
 * Tipografía del panel, la página principal y el registro. Las plantillas que
 * ven los clientes no la usan (tienen sus propias fuentes).
 */
export const dashFont = Inter_Tight({ subsets: ["latin"], variable: "--font-dash", display: "swap" });

/** Titular de la portada: Roboto Flex variable (ancho, grosor y tamaño óptico). */
export const headlineFont = Roboto_Flex({ subsets: ["latin"], axes: ["wdth", "opsz"], variable: "--font-headline", display: "swap" });

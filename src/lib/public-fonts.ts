import { Montserrat, Poppins } from "next/font/google";

/** Tipografías de las landings públicas de Reservas (las mismas de Dopa Booking). */
export const displayFont = Poppins({ weight: ["800", "900"], subsets: ["latin"], variable: "--font-poppins", display: "swap" });
export const bodyFont = Montserrat({ weight: ["300", "400", "500", "600"], subsets: ["latin"], variable: "--font-montserrat", display: "swap" });
export const publicFontClasses = `${displayFont.variable} ${bodyFont.variable}`;

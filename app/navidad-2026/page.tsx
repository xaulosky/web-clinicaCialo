import type { Metadata } from "next";
import NavidadClient from "./NavidadClient";

// Campaña Navidad 2026.
export const metadata: Metadata = {
    title: { absolute: "Navidad CIALO 2026 | Regala bienestar | Clínica Cialo" },
    description: "Promociones de Navidad en Clínica Cialo, Los Ángeles: gift cards y descuentos en depilación láser, Clatuu, toxina botulínica, HydraFacial y más.",
    alternates: { canonical: "/navidad-2026/" },
    openGraph: {
        title: "Navidad CIALO 2026 | Regala bienestar",
        description: "Gift cards y promociones de Navidad en Clínica Cialo, Los Ángeles.",
        type: "website",
        locale: "es_CL",
        url: "https://cialo.cl/navidad-2026/",
        images: [{ url: "/navidad-2026/hero.webp", width: 1672, height: 941, alt: "Navidad en Clínica CIALO" }],
    },
};

export default function NavidadPage() {
    return <NavidadClient />;
}

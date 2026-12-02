import type { Metadata } from "next";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";

export const metadata: Metadata = {
    title: { absolute: "Gift Card | Regala bienestar | Clínica CIALO" },
    description:
        "Regala una Gift Card de Clínica Cialo: elige un monto o un tratamiento, escribe tu dedicatoria y recíbela al instante en tu correo, o que le llegue directo a quien la recibe. Los Ángeles, Biobío.",
    keywords:
        "gift card clinica cialo, tarjeta de regalo estetica, regalar tratamiento, giftcard los angeles, regalo navidad los angeles",
    openGraph: {
        title: "Gift Card Clínica Cialo — Regala bienestar",
        description: "Elige monto o tratamiento, personalízala y recíbela al instante en tu correo.",
        type: "website",
        locale: "es_CL",
        url: "https://cialo.cl/giftcard",
    },
    alternates: { canonical: "https://cialo.cl/giftcard" },
};

/** La tienda de giftcards de ClíniOS: ahí se elige, se paga y se emite. */
const TIENDA = "https://reservas.clinios.cl/cialo/giftcards";

const PASOS = [
    {
        titulo: "Elige el regalo",
        texto: "Un monto para que elija lo que más le guste, o un tratamiento específico.",
        icono: "M21 11.25v8.25a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 1 0 9.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1 1 14.625 7.5H12m0 0V21m-8.625-9.75h18c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125h-18c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z",
    },
    {
        titulo: "Personalízala",
        texto: "Escribe para quién es, de parte de quién y tu mensaje: van impresos en la tarjeta.",
        icono: "m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10",
    },
    {
        titulo: "Paga y recíbela",
        texto: "Pagas en línea y la Gift Card llega al instante a tu correo, o directo al de quien la recibe.",
        icono: "M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75",
    },
    {
        titulo: "Quien la recibe agenda",
        texto: "Agenda su hora y muestra el código en recepción. La fecha de vencimiento va en la tarjeta.",
        icono: "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5",
    },
];

const faqs = [
    {
        pregunta: "¿Cómo recibo la Gift Card?",
        respuesta:
            "Apenas se confirma el pago te llega un correo con el enlace a tu Gift Card y su código único. Puedes reenviarla, imprimirla para entregarla en mano o pedir que le llegue directo a quien la recibe.",
    },
    {
        pregunta: "¿Cuánto tiempo tiene para usarla?",
        respuesta:
            "La vigencia depende de la Gift Card que elijas y se muestra antes de pagar. La fecha exacta de vencimiento aparece en la tarjeta.",
    },
    {
        pregunta: "¿Cómo se usa la Gift Card?",
        respuesta:
            "Se agenda la hora en línea o por WhatsApp (+56 9 8202 8473) y se muestra el código en recepción. Una Gift Card de monto se puede usar en una o varias visitas hasta agotar su saldo.",
    },
    {
        pregunta: "¿Dónde y con quién se puede usar?",
        respuesta:
            "Según el profesional y el lugar donde atiende cada uno. La clínica está en Los Ángeles (Bulnes 220, Of. 509). En Concepción atiende solo el Dr. Nicolás Laucirica, los miércoles, y ahí no se realizan todos los tratamientos: consúltanos antes de comprar.",
    },
    {
        pregunta: "¿Puedo regalar un tratamiento en vez de un monto?",
        respuesta:
            "Sí. Elige «Un tratamiento» y busca el que quieras regalar; la tarjeta muestra el nombre del tratamiento en lugar del monto.",
    },
    {
        pregunta: "¿Se puede cambiar por dinero?",
        respuesta: "No. La Gift Card no es canjeable por dinero y su uso está sujeto a disponibilidad de agenda.",
    },
    {
        pregunta: "¿Qué medios de pago aceptan?",
        respuesta:
            "En línea pagas con tarjeta de débito o crédito en una página de pago segura. También la puedes comprar en recepción, o escribirnos por WhatsApp.",
    },
];

const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Inicio", item: "https://cialo.cl" },
                { "@type": "ListItem", position: 2, name: "Gift Card", item: "https://cialo.cl/giftcard" },
            ],
        },
        {
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
                "@type": "Question",
                name: f.pregunta,
                acceptedAnswer: { "@type": "Answer", text: f.respuesta },
            })),
        },
    ],
};

export default function GiftCardPage() {
    return (
        <div className="flex flex-col min-h-screen bg-[#faf6ef]">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <Navbar transparent />

            {/* Hero */}
            <section className="relative overflow-hidden pt-32 pb-16 md:pb-20 bg-gradient-to-br from-[#1b1a18] via-[#2a2622] to-[#1b1a18]">
                <div className="absolute inset-0 opacity-[0.12] pointer-events-none" aria-hidden="true">
                    <div className="absolute top-16 left-[8%] w-72 h-72 bg-[#b8935f] rounded-full blur-3xl"></div>
                    <div className="absolute -bottom-10 right-[10%] w-96 h-96 bg-[#b8935f] rounded-full blur-3xl"></div>
                </div>
                <div className="relative z-10 max-w-5xl mx-auto px-4 text-center">
                    <span className="inline-flex items-center gap-2 text-[#d9c39b] uppercase tracking-[0.25em] text-xs font-semibold mb-5">
                        <span className="w-8 h-px bg-[#b8935f]" />
                        Regala bienestar
                        <span className="w-8 h-px bg-[#b8935f]" />
                    </span>
                    <h1 className="text-4xl md:text-6xl lg:text-7xl font-[family-name:var(--font-italiana)] text-white mb-5 leading-[1.05]">
                        Un regalo que se siente
                    </h1>
                    <p className="text-lg md:text-xl text-[#cbcfd1] max-w-2xl mx-auto mb-9">
                        Gift Card de Clínica Cialo por <strong className="text-white font-medium">monto</strong> o por{" "}
                        <strong className="text-white font-medium">tratamiento</strong>, con tu dedicatoria. Llega a tu correo apenas pagas.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                        <a
                            href={TIENDA}
                            className="w-full sm:w-auto bg-[#b8935f] text-[#1b1a18] px-8 py-4 rounded-full font-semibold uppercase tracking-wider text-sm hover:bg-[#d9c39b] transition-colors"
                        >
                            Crear mi Gift Card
                        </a>
                        <a
                            href="#como-funciona"
                            className="w-full sm:w-auto border border-white/30 text-white px-8 py-4 rounded-full font-medium text-sm hover:bg-white/10 transition-colors"
                        >
                            Cómo funciona
                        </a>
                    </div>
                    <ul className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-[#cbcfd1]">
                        {["Llega al instante a tu correo", "O directo a quien la recibe", "Pago seguro con tarjeta"].map((t) => (
                            <li key={t} className="flex items-center gap-2">
                                <svg className="w-4 h-4 text-[#b8935f]" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
                                </svg>
                                {t}
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* Comprar: la tienda es la de ClíniOS (ahí se elige, se paga y se emite la Gift Card) */}
            <section id="comprar" className="py-14 md:py-20 scroll-mt-24">
                <div className="max-w-4xl mx-auto px-4">
                    <div className="bg-white rounded-3xl border border-[#eadfcb] shadow-sm p-8 md:p-12 text-center">
                        <span className="text-[#b8935f] uppercase tracking-widest text-xs font-semibold mb-3 block">Arma tu regalo</span>
                        <h2 className="text-3xl md:text-4xl font-[family-name:var(--font-italiana)] text-[#1b1a18] mb-4">
                            Elige, escribe tu dedicatoria y regálala hoy
                        </h2>
                        <p className="text-[#6f6a5c] max-w-2xl mx-auto mb-8 leading-relaxed">
                            Un monto para que elija lo que más le guste, o un tratamiento específico. Ves la tarjeta mientras
                            la armas, pagas en línea y le llega con su código único, lista para usar en la clínica.
                        </p>
                        <ul className="grid sm:grid-cols-3 gap-3 text-left mb-9">
                            {[
                                { t: "Monto o tratamiento", d: "Tú eliges el valor o el tratamiento que regalas." },
                                { t: "Con tu dedicatoria", d: "Para quién es, de parte de quién y tu mensaje." },
                                { t: "Al instante", d: "A tu correo o directo al de quien la recibe." },
                            ].map((b) => (
                                <li key={b.t} className="bg-[#faf6ef] rounded-xl border border-[#eadfcb] p-4">
                                    <p className="font-semibold text-[#1b1a18] text-sm">{b.t}</p>
                                    <p className="text-xs text-[#6f6a5c] mt-1 leading-relaxed">{b.d}</p>
                                </li>
                            ))}
                        </ul>
                        <a
                            href={TIENDA}
                            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto bg-[#1b1a18] text-white px-10 py-4 rounded-full font-semibold uppercase tracking-wider text-sm hover:bg-[#b8935f] hover:text-[#1b1a18] transition-colors"
                        >
                            Crear mi Gift Card
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                            </svg>
                        </a>
                        <p className="text-sm text-[#6f6a5c] max-w-2xl mx-auto mt-5 leading-relaxed">
                            Se usa según el profesional y el lugar donde atiende. La clínica está en Los Ángeles; en Concepción
                            atiende solo el Dr. Nicolás Laucirica, los miércoles, y no realiza todos los tratamientos.
                        </p>
                        <p className="text-xs text-gray-500 mt-4">
                            ¿Prefieres comprarla por WhatsApp?{" "}
                            <a
                                href="https://wa.me/56982028473?text=Hola%2C%20quiero%20comprar%20una%20Gift%20Card%20de%20Cl%C3%ADnica%20Cialo."
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#8a6d3b] underline underline-offset-2"
                            >
                                Escríbenos
                            </a>
                            .
                        </p>
                    </div>
                </div>
            </section>

            {/* Cómo funciona */}
            <section id="como-funciona" className="py-16 md:py-20 bg-white scroll-mt-24">
                <div className="max-w-6xl mx-auto px-4">
                    <div className="text-center mb-12">
                        <span className="text-[#b8935f] uppercase tracking-widest text-xs font-semibold mb-3 block">Paso a paso</span>
                        <h2 className="text-3xl md:text-4xl font-[family-name:var(--font-italiana)] text-[#1b1a18]">Cómo funciona</h2>
                    </div>
                    <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {PASOS.map((p, i) => (
                            <li key={p.titulo} className="relative bg-[#faf6ef] rounded-2xl p-6 border border-[#eadfcb]">
                                <span className="absolute top-5 right-6 text-4xl font-[family-name:var(--font-italiana)] text-[#b8935f]/30" aria-hidden="true">
                                    {i + 1}
                                </span>
                                <span className="inline-flex w-11 h-11 rounded-full bg-[#1b1a18] text-[#d9c39b] items-center justify-center mb-4">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" d={p.icono} />
                                    </svg>
                                </span>
                                <h3 className="font-semibold text-[#1b1a18] mb-1.5">{p.titulo}</h3>
                                <p className="text-sm text-[#6f6a5c] leading-relaxed">{p.texto}</p>
                            </li>
                        ))}
                    </ol>
                    <div className="text-center mt-10">
                        <a
                            href={TIENDA}
                            className="inline-block bg-[#1b1a18] text-white px-8 py-3.5 rounded-full font-semibold uppercase tracking-wider text-sm hover:bg-[#b8935f] hover:text-[#1b1a18] transition-colors"
                        >
                            Crear mi Gift Card
                        </a>
                    </div>
                </div>
            </section>

            {/* Preguntas frecuentes */}
            <section className="py-16 md:py-20">
                <div className="max-w-3xl mx-auto px-4">
                    <div className="text-center mb-10">
                        <span className="text-[#b8935f] uppercase tracking-widest text-xs font-semibold mb-3 block">FAQ</span>
                        <h2 className="text-3xl md:text-4xl font-[family-name:var(--font-italiana)] text-[#1b1a18]">Preguntas frecuentes</h2>
                    </div>
                    <div className="space-y-3">
                        {faqs.map((faq) => (
                            <details key={faq.pregunta} className="group bg-white rounded-xl overflow-hidden shadow-sm border border-[#eadfcb]">
                                <summary className="flex items-center justify-between p-5 cursor-pointer hover:bg-[#faf6ef] transition-colors list-none">
                                    <h3 className="font-semibold text-[#1b1a18] pr-4">{faq.pregunta}</h3>
                                    <svg className="w-5 h-5 text-[#b8935f] flex-shrink-0 group-open:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </summary>
                                <div className="px-5 pb-5">
                                    <p className="text-[#6f6a5c] leading-relaxed">{faq.respuesta}</p>
                                </div>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            <Footer />
        </div>
    );
}

'use client';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Navbar from '@/app/components/Navbar';
import Footer from '@/app/components/Footer';
import { useRouter } from 'next/navigation';
import { useCartStore } from '@/lib/cart-store';
import { tratamientosData } from '@/data/tratamientos';

/** Cierre de la campaña: desde este momento la página deja de vender tratamientos (las gift cards siguen). */
const NAVIDAD_DEADLINE = new Date('2026-12-24T23:59:59-03:00');
const TIENDA_GIFTCARDS = 'https://reservas.clinios.cl/cialo/giftcards';
const WHATSAPP = '56982028473';
const POPUP_KEY = 'cialo_navidad_popup_2026';
const IMG = '/navidad-2026';

type OfertaNavidad = {
    id: string;
    nombre: string;
    descripcion: string;
    precioOriginal: number;
    precioOferta: number;
    /** % de descuento (0 = combo o precio especial sin precio normal de referencia). */
    descuento: number;
    etiqueta?: string;
    imagen: string;
    /** La foto es un equipo recortado sobre blanco: se muestra entera. */
    imagenCompleta?: boolean;
    categoria: string;
    duracion?: string;
    incluye: string[];
    /** Cómo se llama lo que se elige en `packs`. */
    etiquetaPacks?: string;
    /** Oferta por porcentaje sobre opciones: el cliente elige una y la paga con descuento. */
    packs?: { nombre: string; precio: number }[];
};

/** Packs de depilación vigentes, tomados de la ficha del tratamiento (mismo filtro que el Cyber). */
const PACKS_DEPILACION = (tratamientosData.find((t) => t.id === 'depilacion-laser')?.planes ?? [])
    .filter((p) => p.nombre.startsWith('PLAN') && !p.nombre.includes('ROSTRO COMPLETO'))
    .map((p) => ({ nombre: nombrePack(p.nombre), precio: p.precio }));

function nombrePack(raw: string): string {
    // "PLAN 8 SESIONES DE DEPILACIÓN POMULOS" -> "Pomulos (8 sesiones)"
    const sesiones = raw.match(/(\d+)\s+SESIONES/i)?.[1];
    const zona = raw
        .replace(/[ÒÓ]/g, 'O')
        .replace(/^PLAN\s+/i, '')
        .replace(/\d+\s+SESIONES\s*/i, '')
        .replace(/^(DE\s+)?DEPILACION\s*/i, '')
        .replace(/^DE\s+/i, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
    const cerrada = (zona.match(/\(/g)?.length ?? 0) > (zona.match(/\)/g)?.length ?? 0) ? `${zona})` : zona;
    const bonita = cerrada.charAt(0).toUpperCase() + cerrada.slice(1);
    return sesiones ? `${bonita} (${sesiones} sesiones)` : bonita;
}

/** Opción de precio único tomada de la ficha del tratamiento. */
function opcion(id: string, nombre: string): { nombre: string; precio: number }[] {
    const precio = tratamientosData.find((t) => t.id === id)?.valorDesde;
    return precio ? [{ nombre, precio }] : [];
}

const OPCIONES_TOXINA = [
    ...opcion('toxina-tercio-superior', 'Tercio superior'),
    ...opcion('toxina-full-face', 'Full face'),
    ...opcion('toxina-bruxismo', 'Bruxismo (maseteros)'),
];

/** Mismos valores publicados en /clatuu-alpha-los-angeles. */
const OPCIONES_CLATUU = [
    { nombre: '1 aplicador', precio: 180000 },
    { nombre: '2 aplicadores', precio: 320000 },
    { nombre: 'Pack 4 aplicadores', precio: 580000 },
    { nombre: 'Pack 6 aplicadores', precio: 800000 },
    { nombre: 'Pack 10 aplicadores', precio: 1200000 },
];

/** Precio con descuento, redondeado a la centena. */
function conDescuento(precio: number, pct: number): number {
    return Math.round((precio * (100 - pct)) / 100 / 100) * 100;
}

function formatPrice(price: number): string {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 }).format(price);
}

// Promos definidas por la clínica (2 de diciembre de 2026).
const ofertas: OfertaNavidad[] = [
    {
        id: 'navidad-26-depilacion',
        nombre: 'Depilación Láser',
        descripcion: 'Cualquier pack de depilación láser Soprano Titanium con 15% de descuento.',
        precioOriginal: 0,
        precioOferta: 0,
        descuento: 15,
        imagen: `${IMG}/depilacion.webp`,
        categoria: 'Depilación Láser',
        incluye: ['Todos los packs por zona', 'Láser Soprano Titanium'],
        etiquetaPacks: 'Elige tu pack',
        packs: PACKS_DEPILACION,
    },
    {
        id: 'navidad-26-clatuu',
        nombre: 'Clatuu Alpha',
        descripcion: 'Criolipólisis 360° para reducir grasa localizada sin cirugía.',
        precioOriginal: 0,
        precioOferta: 0,
        descuento: 20,
        imagen: '/tecnologias/clatuu/clatuu-alpha-cialo.webp',
        imagenCompleta: true,
        categoria: 'Corporal',
        duracion: '60 a 90 min',
        incluye: ['Enfriamiento envolvente 360°', 'Sin cirugía ni agujas'],
        etiquetaPacks: 'Elige los aplicadores',
        packs: OPCIONES_CLATUU,
    },
    {
        id: 'navidad-26-toxina',
        nombre: 'Toxina Botulínica',
        descripcion: 'Suaviza las líneas de expresión o relaja los maseteros, con resultados naturales.',
        precioOriginal: 0,
        precioOferta: 0,
        descuento: 10,
        imagen: `${IMG}/inyectables.webp`,
        categoria: 'Facial',
        duracion: '20 a 30 min',
        incluye: ['Aplicada por médicos', 'Requiere evaluación'],
        etiquetaPacks: 'Elige la zona',
        packs: OPCIONES_TOXINA,
    },
    {
        id: 'navidad-26-juvelook',
        nombre: 'Juvelook',
        descripcion: 'Bioestimulador que mejora la firmeza y la calidad de la piel.',
        precioOriginal: 400000,
        precioOferta: 360000,
        descuento: 10,
        imagen: '/tratamientos/juvelook/1.webp',
        categoria: 'Facial',
        duracion: '30 min',
        incluye: ['Aplicado por médicos', 'Requiere evaluación'],
    },
    {
        id: 'navidad-26-resurfx',
        nombre: 'ResurFX · 1 Sesión',
        descripcion: 'Láser fraccional no ablativo para renovar la textura de la piel.',
        precioOriginal: 0,
        precioOferta: 150000,
        descuento: 0,
        etiqueta: 'Precio Navidad',
        imagen: `${IMG}/piel.webp`,
        categoria: 'Facial',
        incluye: ['Láser fraccional no ablativo', 'Recuperación corta'],
    },
    {
        id: 'navidad-26-coolpeel-exosomas',
        nombre: 'CoolPeel + Exosomas',
        descripcion: 'Láser CO₂ fraccionado TetraPro potenciado con exosomas.',
        precioOriginal: 0,
        precioOferta: 175000,
        descuento: 0,
        etiqueta: 'Precio Navidad',
        imagen: `${IMG}/piel.webp`,
        categoria: 'Facial',
        duracion: '45 min',
        incluye: ['Láser CO₂ CoolPeel', 'Exosomas', 'Requiere evaluación'],
    },
    {
        id: 'navidad-26-hydrafacial',
        nombre: 'Limpieza HydraFacial',
        descripcion: 'Limpieza, exfoliación, extracción e hidratación en una sola sesión.',
        precioOriginal: tratamientosData.find((t) => t.id === 'hydrafacial')?.valorDesde ?? 0,
        precioOferta: 70000,
        descuento: 0,
        etiqueta: 'Precio Navidad',
        imagen: `${IMG}/bienestar.webp`,
        categoria: 'Facial',
        incluye: ['HydraFacial MD', 'Sin tiempo de recuperación'],
    },
    {
        id: 'navidad-26-inbody',
        nombre: 'InBody 970',
        descripcion: 'Examen de composición corporal: masa muscular, grasa, agua y grasa visceral.',
        precioOriginal: tratamientosData.find((t) => t.id === 'examen-inbody')?.valorDesde ?? 0,
        precioOferta: 10000,
        descuento: 0,
        etiqueta: 'Precio Navidad',
        imagen: '/blog/inbody-970-medicion.png',
        categoria: 'Corporal',
        duracion: '15 min',
        incluye: ['Bioimpedancia de grado médico', 'Sin evaluación previa'],
    },
];

const IDEAS_GIFTCARD = [
    { para: 'Para mamá', idea: 'CoolPeel con exosomas' },
    { para: 'Para tu pareja', idea: 'Toxina botulínica o Clatuu' },
    { para: 'Para tu hermana', idea: 'Un pack de depilación láser' },
    { para: 'Si no sabes qué regalar', idea: 'Un monto libre para que elija' },
];

const GARANTIAS = ['Hasta 12 cuotas', 'Pago seguro online', 'Agenda hasta 2 meses después'];

function Check() {
    return (
        <svg className="h-4 w-4 shrink-0 text-gold" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
    );
}

export default function NavidadClient() {
    const router = useRouter();
    const addItem = useCartStore((state) => state.addItem);

    // true solo en el navegador: la vigencia depende de la hora del visitante, no de la del build.
    const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
    const [filtro, setFiltro] = useState('Todas');
    const [packSeleccionado, setPackSeleccionado] = useState<Record<string, number>>({});
    const [popupOpen, setPopupOpen] = useState(false);

    // Popup navideño: una vez por sesión, a los pocos segundos.
    useEffect(() => {
        try {
            if (sessionStorage.getItem(POPUP_KEY)) return;
        } catch {}
        const t = setTimeout(() => setPopupOpen(true), 4000);
        return () => clearTimeout(t);
    }, []);

    const cerrarPopup = useCallback(() => {
        setPopupOpen(false);
        try {
            sessionStorage.setItem(POPUP_KEY, '1');
        } catch {}
    }, []);

    useEffect(() => {
        if (!popupOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && cerrarPopup();
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [popupOpen, cerrarPopup]);

    const categorias = ['Todas', ...Array.from(new Set(ofertas.map((o) => o.categoria)))];
    const ofertasFiltradas = filtro === 'Todas' ? ofertas : ofertas.filter((o) => o.categoria === filtro);

    const handleBuy = (oferta: OfertaNavidad) => {
        const pack = oferta.packs ? oferta.packs[packSeleccionado[oferta.id] ?? -1] : undefined;
        if (oferta.packs && !pack) return;
        addItem({
            id: pack ? `${oferta.id}-${packSeleccionado[oferta.id]}` : oferta.id,
            name: pack ? `${oferta.nombre} ${pack.nombre} (Navidad -${oferta.descuento}%)` : `${oferta.nombre} (Navidad)`,
            price: pack ? conDescuento(pack.precio, oferta.descuento) : oferta.precioOferta,
            type: 'tratamiento',
            image: oferta.imagen,
            categoria: oferta.categoria,
        });
        router.push('/checkout');
    };

    const vigente = !mounted || new Date() < NAVIDAD_DEADLINE;

    return (
        <div className="flex min-h-screen flex-col bg-cream">
            <Navbar transparent />

            {/* ── HERO ── */}
            <section className="relative flex min-h-[88vh] items-center overflow-hidden bg-ink text-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={`${IMG}/hero.webp`}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover object-[70%_center]"
                    fetchPriority="high"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/10" aria-hidden="true" />
                <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink/70 to-transparent" aria-hidden="true" />

                <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-36 lg:px-8">
                    <div className="max-w-xl">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-gold">Navidad CIALO · 2026</p>
                        <h1 className="mt-6 font-[family-name:var(--font-italiana)] text-5xl leading-[1.05] md:text-7xl">
                            Regala bienestar
                            <span className="block italic text-goldlt">esta Navidad</span>
                        </h1>
                        <div className="mt-8 h-px w-20 bg-gold" aria-hidden="true" />
                        <p className="mt-8 max-w-md text-lg font-light leading-relaxed text-white/75">
                            Gift cards y tratamientos seleccionados para regalar, o para regalarte, en Clínica CIALO, Los Ángeles.
                        </p>
                        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                            <a
                                href={TIENDA_GIFTCARDS}
                                className="inline-flex items-center justify-center rounded-full bg-gold px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-ink transition-colors duration-300 hover:bg-white"
                            >
                                Comprar Gift Card
                            </a>
                            <a
                                href="#promociones"
                                className="inline-flex items-center justify-center rounded-full border border-white/25 px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:border-gold hover:text-gold"
                            >
                                Ver promociones
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── GARANTÍAS ── */}
            <div className="border-b border-ink/10 bg-white">
                <ul className="mx-auto flex max-w-5xl flex-col items-center justify-center gap-3 px-5 py-5 text-xs font-medium uppercase tracking-[0.15em] text-olive sm:flex-row sm:gap-10">
                    {GARANTIAS.map((g) => (
                        <li key={g} className="flex items-center gap-2">
                            <Check />
                            {g}
                        </li>
                    ))}
                </ul>
            </div>

            {/* ── GIFT CARD ── */}
            <section className="bg-white py-24">
                <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-2 lg:px-8">
                    <div className="relative">
                        <div className="absolute -left-4 -top-4 h-full w-full rounded-3xl border border-gold/30" aria-hidden="true" />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={`${IMG}/giftcard.webp`}
                            alt="Gift Card de Clínica CIALO con sobre y cinta dorada"
                            className="relative aspect-square w-full rounded-3xl object-cover shadow-xl"
                            loading="lazy"
                        />
                    </div>
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-gold-dark">Gift Card CIALO</p>
                        <h2 className="mt-4 font-[family-name:var(--font-italiana)] text-4xl leading-tight text-ink md:text-5xl">
                            El regalo que siempre acierta
                        </h2>
                        <p className="mt-6 text-lg font-light leading-relaxed text-olive">
                            Elige un monto o un tratamiento, escribe tu mensaje y recíbela al instante por correo, lista para regalar. Quien la recibe agenda su hora.
                        </p>

                        <dl className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
                            {IDEAS_GIFTCARD.map((i) => (
                                <div key={i.para} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                                    <dt className="text-sm font-semibold text-ink">{i.para}</dt>
                                    <dd className="text-sm text-olive">{i.idea}</dd>
                                </div>
                            ))}
                        </dl>

                        <a
                            href={TIENDA_GIFTCARDS}
                            className="mt-10 inline-flex items-center gap-3 rounded-full bg-ink px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:bg-gold"
                        >
                            Comprar Gift Card
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                        </a>
                    </div>
                </div>
            </section>

            {/* ── PROMOCIONES ── */}
            <section id="promociones" className="scroll-mt-24 py-24">
                <div className="mx-auto max-w-7xl px-5 lg:px-8">
                    <div className="mx-auto max-w-2xl text-center">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-gold-dark">Promociones de Navidad</p>
                        <h2 className="mt-4 font-[family-name:var(--font-italiana)] text-4xl leading-tight text-ink md:text-5xl">
                            Para regalar o regalarte
                        </h2>
                        <p className="mt-5 font-light leading-relaxed text-olive">
                            Paga online, congela el precio y agenda después. Válidas hasta el 24 de diciembre.
                        </p>
                    </div>

                    <nav className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-3 border-b border-ink/10" aria-label="Categorías">
                        {categorias.map((c) => (
                            <button
                                key={c}
                                type="button"
                                onClick={() => setFiltro(c)}
                                className={`-mb-px border-b-2 pb-3 text-xs font-semibold uppercase tracking-[0.15em] transition-colors ${filtro === c ? 'border-gold text-ink' : 'border-transparent text-olive hover:text-ink'}`}
                            >
                                {c}
                            </button>
                        ))}
                    </nav>

                    {!vigente && (
                        <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-gold/40 bg-white p-6 text-center">
                            <p className="font-semibold text-ink">Las promociones de Navidad ya finalizaron.</p>
                            <p className="mt-1 text-sm text-olive">Las gift cards siguen disponibles todo el año.</p>
                        </div>
                    )}

                    <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                        {ofertasFiltradas.map((o) => {
                            const pack = o.packs ? o.packs[packSeleccionado[o.id] ?? -1] : undefined;
                            const insignia = o.descuento > 0 ? `${o.descuento}% off` : o.etiqueta;
                            return (
                                <article key={o.id} className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_rgba(27,26,24,0.06)] ring-1 ring-ink/5 transition-shadow duration-300 hover:shadow-xl">
                                    <div className="relative aspect-[4/3] overflow-hidden">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={o.imagen}
                                            alt=""
                                            className={`h-full w-full transition-transform duration-700 group-hover:scale-105 ${o.imagenCompleta ? 'bg-white object-contain p-4' : 'object-cover'}`}
                                            loading="lazy"
                                        />
                                        {insignia && (
                                            <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-ink backdrop-blur-sm">
                                                {insignia}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-1 flex-col p-7">
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-dark">
                                            {[o.categoria, o.duracion].filter(Boolean).join(' · ')}
                                        </p>
                                        <h3 className="mt-3 font-[family-name:var(--font-italiana)] text-2xl leading-snug text-ink">{o.nombre}</h3>
                                        <p className="mt-3 text-sm font-light leading-relaxed text-olive">{o.descripcion}</p>
                                        <ul className="mt-5 space-y-2">
                                            {o.incluye.map((i) => (
                                                <li key={i} className="flex items-center gap-2.5 text-sm text-ink/75">
                                                    <Check />
                                                    {i}
                                                </li>
                                            ))}
                                        </ul>

                                        <div className="mt-auto pt-7">
                                            {o.packs ? (
                                                <>
                                                    <label htmlFor={`pack-${o.id}`} className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.2em] text-olive">
                                                        {o.etiquetaPacks}
                                                    </label>
                                                    <select
                                                        id={`pack-${o.id}`}
                                                        value={packSeleccionado[o.id] ?? ''}
                                                        onChange={(e) => setPackSeleccionado((prev) => ({ ...prev, [o.id]: Number(e.target.value) }))}
                                                        className="w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm text-ink focus:border-gold focus:outline-none"
                                                    >
                                                        <option value="" disabled>Selecciona…</option>
                                                        {o.packs.map((p, idx) => (
                                                            <option key={p.nombre} value={idx}>
                                                                {p.nombre} — {formatPrice(conDescuento(p.precio, o.descuento))}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <div className="mt-4 flex items-baseline gap-3 border-t border-ink/10 pt-4">
                                                        {pack ? (
                                                            <>
                                                                <span className="font-[family-name:var(--font-italiana)] text-3xl text-ink">{formatPrice(conDescuento(pack.precio, o.descuento))}</span>
                                                                <span className="text-sm text-olive/70 line-through">{formatPrice(pack.precio)}</span>
                                                            </>
                                                        ) : (
                                                            <span className="text-sm text-olive">{o.descuento}% de descuento sobre la opción que elijas</span>
                                                        )}
                                                    </div>
                                                </>
                                            ) : (
                                                <div className="flex items-baseline gap-3 border-t border-ink/10 pt-4">
                                                    <span className="font-[family-name:var(--font-italiana)] text-3xl text-ink">{formatPrice(o.precioOferta)}</span>
                                                    {o.precioOriginal > 0 && <span className="text-sm text-olive/70 line-through">{formatPrice(o.precioOriginal)}</span>}
                                                </div>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => handleBuy(o)}
                                                disabled={!vigente || (Boolean(o.packs) && !pack)}
                                                className="mt-5 w-full rounded-full bg-ink py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:bg-gold disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/40"
                                            >
                                                {vigente ? 'Comprar' : 'Finalizada'}
                                            </button>
                                            <a
                                                href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, quiero consultar por la promo de Navidad: ${o.nombre}`)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="mt-3 block text-center text-xs text-olive transition-colors hover:text-gold-dark"
                                            >
                                                Consultar por WhatsApp
                                            </a>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ── CONDICIONES ── */}
            <section className="border-t border-ink/10 bg-white py-16">
                <div className="mx-auto max-w-4xl px-5 lg:px-8">
                    <p className="text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-gold-dark">Condiciones</p>
                    <ul className="mt-8 grid gap-x-10 gap-y-3 text-sm font-light leading-relaxed text-olive md:grid-cols-2">
                        <li>Promociones válidas para compras online hasta el 24 de diciembre de 2026 o hasta agotar cupos.</li>
                        <li>Tienes un máximo de 2 meses desde la compra para agendar tu tratamiento.</li>
                        <li>Algunos tratamientos requieren una evaluación previa con el profesional.</li>
                        <li>Agendamiento según la disponibilidad de los profesionales.</li>
                        <li>No acumulable con otros descuentos, cupones ni convenios.</li>
                        <li>
                            Aplica nuestra{' '}
                            <Link href="/politica-pagos/" className="font-medium text-gold-dark underline-offset-4 hover:underline">
                                Política de Pagos y Devoluciones
                            </Link>
                            .
                        </li>
                    </ul>
                </div>
            </section>

            {/* ── CTA FINAL ── */}
            <section className="relative overflow-hidden bg-ink py-28 text-center text-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${IMG}/giftcard.webp`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" loading="lazy" />
                <div className="absolute inset-0 bg-ink/60" aria-hidden="true" />
                <div className="relative z-10 mx-auto max-w-2xl px-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-gold">¿No sabes qué regalar?</p>
                    <h2 className="mt-5 font-[family-name:var(--font-italiana)] text-4xl leading-tight md:text-6xl">Una Gift Card CIALO</h2>
                    <p className="mx-auto mt-6 max-w-md font-light leading-relaxed text-white/70">
                        Tú eliges el monto; quien la recibe escoge su tratamiento.
                    </p>
                    <a
                        href={TIENDA_GIFTCARDS}
                        className="mt-10 inline-flex items-center justify-center rounded-full bg-gold px-10 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-ink transition-colors duration-300 hover:bg-white"
                    >
                        Comprar Gift Card
                    </a>
                </div>
            </section>

            <Footer />

            {/* ── POPUP NAVIDAD ── */}
            {popupOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Navidad CIALO">
                    <div className="absolute inset-0 animate-fade-in bg-ink/70 backdrop-blur-sm" onClick={cerrarPopup} />
                    <div className="relative z-10 w-full max-w-md animate-fade-in-up overflow-hidden rounded-3xl bg-white shadow-2xl">
                        <button
                            type="button"
                            onClick={cerrarPopup}
                            aria-label="Cerrar"
                            className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-ink/40 text-white backdrop-blur-sm transition-colors hover:bg-ink/60"
                        >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        <div className="relative h-52 overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={`${IMG}/giftcard.webp`} alt="" className="h-full w-full object-cover" />
                            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" aria-hidden="true" />
                            <div className="absolute inset-x-0 bottom-0 p-6 text-center text-white">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.4em] text-gold">Navidad CIALO</p>
                                <p className="mt-2 font-[family-name:var(--font-italiana)] text-3xl leading-tight">Regala bienestar</p>
                            </div>
                        </div>
                        <div className="px-8 pb-8 pt-6 text-center">
                            <p className="text-sm font-light leading-relaxed text-olive">
                                Gift cards listas para regalar al instante y promociones de Navidad en tratamientos, hasta el 24 de diciembre.
                            </p>
                            <a
                                href={TIENDA_GIFTCARDS}
                                onClick={cerrarPopup}
                                className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-gold px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ink transition-colors duration-300 hover:bg-ink hover:text-white"
                            >
                                Comprar Gift Card
                            </a>
                            <a
                                href="#promociones"
                                onClick={cerrarPopup}
                                className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-ink/15 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ink transition-colors duration-300 hover:border-gold hover:text-gold-dark"
                            >
                                Ver promociones
                            </a>
                            <button
                                type="button"
                                onClick={cerrarPopup}
                                className="mt-4 text-[11px] font-medium uppercase tracking-[0.2em] text-olive/60 transition-colors hover:text-ink"
                            >
                                Quizás después
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

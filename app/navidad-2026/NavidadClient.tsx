'use client';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Navbar from '@/app/components/Navbar';
import Footer from '@/app/components/Footer';
import { tratamientosData } from '@/data/tratamientos';

/** Cierre de la campaña: desde este momento la página deja de vender tratamientos (las gift cards siguen). */
const NAVIDAD_DEADLINE = new Date('2026-12-24T23:59:59-03:00');
const TIENDA_GIFTCARDS = 'https://reservas.clinios.cl/cialo/giftcards';
/** Las promos se compran y se pagan en ClíniOS: el id de la oferta es el código de la promoción allá. */
const TIENDA_PROMOS = 'https://reservas.clinios.cl/cialo/promociones';
/** Lo que ClíniOS tiene a la venta ahora (public/promos-clinios.php): manda sobre los valores de este archivo. */
const PROMOS_CLINIOS = '/promos-clinios.php';
/** Las promociones de ClíniOS que son de esta campaña. */
const PREFIJO_CAMPANA = 'navidad-';
const WHATSAPP = '56982028473';
const POPUP_KEY = 'cialo_navidad_popup_2026';
const IMG = '/navidad-2026';

type OfertaNavidad = {
    id: string;
    nombre: string;
    descripcion: string;
    /** Reemplaza al porcentaje en la insignia. */
    etiqueta?: string;
    imagen: string;
    /** La foto es un equipo recortado sobre blanco: se muestra entera. */
    imagenCompleta?: boolean;
    categoria: string;
    duracion?: string;
    incluye: string[];
    /** Cómo se llama lo que se elige cuando hay varias opciones. */
    etiquetaPacks?: string;
    /** Lo que se puede comprar. Se usa mientras carga ClíniOS o si no responde. */
    opciones: Opcion[];
};

type Opcion = { id: string; nombre: string; precioNormal: number; precio: number };

/** Una promoción como la entrega ClíniOS. */
type PromoClinios = { codigo: string; nombre: string; descripcion: string; hasta: string | null; opciones: Opcion[] };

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

/** El id de una opción en ClíniOS: "Axilas (6 sesiones)" -> "axilas-6-sesiones". */
function idOpcion(nombre: string): string {
    return nombre
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60)
        .replace(/-$/, '');
}

/** Opciones con el mismo porcentaje de descuento sobre su precio normal. */
function conPorcentaje(packs: { nombre: string; precio: number }[], pct: number): Opcion[] {
    return packs.map((p) => ({ id: idOpcion(p.nombre), nombre: p.nombre, precioNormal: p.precio, precio: conDescuento(p.precio, pct) }));
}

/** Una sola opción, a precio de promoción. */
function precioUnico(precio: number, precioNormal = precio): Opcion[] {
    return [{ id: '', nombre: '', precioNormal, precio }];
}

/** "15% off" si todas bajan lo mismo, "Hasta 20% off" si no, y nada si no hay descuento. */
function textoDescuento(opciones: Opcion[]): string {
    const pcts = opciones.map((o) => (o.precioNormal > o.precio ? Math.round((1 - o.precio / o.precioNormal) * 100) : 0));
    const max = Math.max(0, ...pcts);
    if (max === 0) return '';
    return pcts.every((p) => p === max) ? `${max}%` : `Hasta ${max}%`;
}

/** Las zonas en que se agrupan los packs, por lo que dice su nombre: la primera que calza. */
const ZONAS: [string, RegExp][] = [
    ['Cuerpo completo', /cuerpo completo/],
    ['Zona íntima y glúteos', /rebaje|gluteo|perianal/],
    ['Piernas y pies', /pierna|pies/],
    ['Brazos y axilas', /brazo|axila|mano/],
    ['Torso y espalda', /torax|abdomen|linea alba|areola|espalda|cuello posterior/],
    ['Rostro y cuello', /./],
];
/** Con menos opciones que estas no hace falta agrupar. */
const MINIMO_POR_ZONAS = 12;

/** Los packs de depilación, por zona y en el orden de `ZONAS`. `null`: se muestran en una sola lista. */
function porZonas(oferta: OfertaNavidad): [string, Opcion[]][] | null {
    if (oferta.categoria !== 'Depilación Láser' || oferta.opciones.length < MINIMO_POR_ZONAS) return null;
    const zonaDe = (o: Opcion) => {
        const nombre = o.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        return ZONAS.find(([, patron]) => patron.test(nombre))?.[0];
    };
    return ZONAS.map(([zona]): [string, Opcion[]] => [zona, oferta.opciones.filter((o) => zonaDe(o) === zona)]).filter(([, opciones]) => opciones.length > 0);
}

/** Las ofertas con lo que ClíniOS vende hoy: sus opciones y precios, sin las apagadas y con las nuevas de la campaña. */
function conClinios(promos: PromoClinios[]): OfertaNavidad[] {
    const deCampana = promos.filter((p) => p.codigo.startsWith(PREFIJO_CAMPANA));
    const conocidas = ofertas.flatMap((o) => {
        const viva = deCampana.find((p) => p.codigo === o.id);
        return viva ? [{ ...o, opciones: viva.opciones }] : [];
    });
    const nuevas = deCampana
        .filter((p) => !ofertas.some((o) => o.id === p.codigo))
        .map((p) => ({
            id: p.codigo,
            nombre: p.nombre.replace(/^navidad:\s*/i, ''),
            descripcion: p.descripcion,
            imagen: `${IMG}/bienestar.webp`,
            categoria: 'Más promociones',
            incluye: [],
            opciones: p.opciones,
        }));
    return [...conocidas, ...nuevas];
}

/** "24 de diciembre", del último día en que se vende alguna. `null` si ninguna tiene fecha. */
function cierreDe(promos: PromoClinios[]): string | null {
    const ultima = promos.filter((p) => p.codigo.startsWith(PREFIJO_CAMPANA)).map((p) => p.hasta ?? '').sort().at(-1);
    return ultima ? new Date(`${ultima}T12:00:00`).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' }) : null;
}

function formatPrice(price: number): string {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 }).format(price);
}

// Promos definidas por la clínica (2 de diciembre de 2026).
const ofertas: OfertaNavidad[] = [
    {
        id: 'navidad-26-depilacion',
        nombre: 'Depilación Láser',
        descripcion: 'Packs de depilación láser Soprano Titanium para la zona que elijas.',
        imagen: `${IMG}/depilacion.webp`,
        categoria: 'Depilación Láser',
        incluye: [],
        etiquetaPacks: 'Elige tu pack',
        opciones: conPorcentaje(PACKS_DEPILACION, 15),
    },
    {
        id: 'navidad-26-clatuu',
        nombre: 'Clatuu Alpha',
        descripcion: 'Criolipólisis 360° para reducir grasa localizada sin cirugía.',
        imagen: '/tecnologias/clatuu/clatuu-alpha-cialo.webp',
        imagenCompleta: true,
        categoria: 'Corporal',
        duracion: '60 a 90 min',
        incluye: ['Enfriamiento envolvente 360°', 'Sin cirugía ni agujas'],
        etiquetaPacks: 'Elige los aplicadores',
        opciones: conPorcentaje(OPCIONES_CLATUU, 20),
    },
    {
        id: 'navidad-26-toxina',
        nombre: 'Toxina Botulínica',
        descripcion: 'Suaviza las líneas de expresión o relaja los maseteros, con resultados naturales.',
        imagen: `${IMG}/inyectables.webp`,
        categoria: 'Facial',
        duracion: '20 a 30 min',
        incluye: ['Aplicada por médicos', 'Requiere evaluación'],
        etiquetaPacks: 'Elige la zona',
        opciones: conPorcentaje(OPCIONES_TOXINA, 10),
    },
    {
        id: 'navidad-26-juvelook',
        nombre: 'Juvelook',
        descripcion: 'Bioestimulador que mejora la firmeza y la calidad de la piel.',
        opciones: precioUnico(400000, 440000),
        imagen: '/tratamientos/juvelook/1.webp',
        categoria: 'Facial',
        duracion: '30 min',
        incluye: ['Aplicado por médicos', 'Requiere evaluación'],
    },
    {
        id: 'navidad-26-resurfx',
        nombre: 'ResurFX · 1 Sesión',
        descripcion: 'Láser fraccional no ablativo para renovar la textura de la piel.',
        opciones: precioUnico(150000),
        etiqueta: 'Precio Navidad',
        imagen: `${IMG}/piel.webp`,
        categoria: 'Facial',
        incluye: ['Láser fraccional no ablativo', 'Recuperación corta'],
    },
    {
        id: 'navidad-26-coolpeel-exosomas',
        nombre: 'CoolPeel + Exosomas',
        descripcion: 'Láser CO₂ fraccionado TetraPro potenciado con exosomas.',
        opciones: precioUnico(175000),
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
        opciones: precioUnico(70000, tratamientosData.find((t) => t.id === 'hydrafacial')?.valorDesde ?? undefined),
        etiqueta: 'Precio Navidad',
        imagen: `${IMG}/bienestar.webp`,
        categoria: 'Facial',
        incluye: ['HydraFacial MD', 'Sin tiempo de recuperación'],
    },
    {
        id: 'navidad-26-inbody',
        nombre: 'InBody 970',
        descripcion: 'Examen de composición corporal: masa muscular, grasa, agua y grasa visceral.',
        opciones: precioUnico(10000, tratamientosData.find((t) => t.id === 'examen-inbody')?.valorDesde ?? undefined),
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

const GARANTIAS = ['Paga con Mercado Pago', 'Pago seguro online', 'Agenda hasta 2 meses después'];

function Check() {
    return (
        <svg className="h-4 w-4 shrink-0 text-gold" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
    );
}

function Precio({ opcion }: { opcion: Opcion }) {
    return (
        <>
            <span className="font-[family-name:var(--font-italiana)] text-3xl text-ink">{formatPrice(opcion.precio)}</span>
            {opcion.precioNormal > opcion.precio && <span className="text-sm text-olive/70 line-through">{formatPrice(opcion.precioNormal)}</span>}
        </>
    );
}

export default function NavidadClient() {
    // true solo en el navegador: la vigencia depende de la hora del visitante, no de la del build.
    const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
    const [filtro, setFiltro] = useState('Todas');
    const [packSeleccionado, setPackSeleccionado] = useState<Record<string, string>>({});
    // Lo que ClíniOS vende ahora; null mientras carga o si no responde.
    const [promos, setPromos] = useState<PromoClinios[] | null>(null);
    const [popupOpen, setPopupOpen] = useState(false);

    useEffect(() => {
        const control = new AbortController();
        fetch(PROMOS_CLINIOS, { signal: control.signal, cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => Array.isArray(d?.promociones) && setPromos(d.promociones))
            .catch(() => {});
        return () => control.abort();
    }, []);

    // Popup navideño: una vez por sesión, a los pocos segundos y solo si la persona sigue en la portada.
    useEffect(() => {
        try {
            if (sessionStorage.getItem(POPUP_KEY)) return;
        } catch {}
        const soltar = () => {
            clearTimeout(t);
            window.removeEventListener('scroll', soltar);
            window.removeEventListener('pointerdown', soltar);
        };
        const t = setTimeout(() => {
            soltar();
            setPopupOpen(true);
        }, 4000);
        window.addEventListener('scroll', soltar, { passive: true });
        window.addEventListener('pointerdown', soltar);
        return soltar;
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

    const vivas = promos === null ? null : conClinios(promos);
    const vigente = vivas === null ? !mounted || new Date() < NAVIDAD_DEADLINE : vivas.length > 0;
    // Terminada la campaña se siguen viendo, como finalizadas.
    const visibles = vivas === null || vivas.length === 0 ? ofertas : vivas;
    const cierre = promos === null || !vigente ? '24 de diciembre' : cierreDe(promos);

    const categorias = ['Todas', ...Array.from(new Set(visibles.map((o) => o.categoria)))];
    const ofertasFiltradas = filtro === 'Todas' || !categorias.includes(filtro) ? visibles : visibles.filter((o) => o.categoria === filtro);

    /** Lo que se compraría: la única opción, o la elegida si hay varias. */
    const opcionElegida = (oferta: OfertaNavidad) =>
        oferta.opciones.length === 1 ? oferta.opciones[0] : oferta.opciones.find((x) => x.id === packSeleccionado[oferta.id]);

    const opcionDeLista = (p: Opcion) => (
        <option key={p.id} value={p.id}>
            {p.nombre} — {formatPrice(p.precio)}
        </option>
    );

    /** Sin opción elegida, el botón abre la lista en vez de quedar apagado. */
    const abrirLista = (id: string) => {
        const lista = document.getElementById(`pack-${id}`);
        if (!(lista instanceof HTMLSelectElement)) return;
        lista.focus();
        try {
            lista.showPicker();
        } catch {}
    };

    const handleBuy = (oferta: OfertaNavidad) => {
        const elegida = opcionElegida(oferta);
        if (!elegida) return;
        window.location.assign(`${TIENDA_PROMOS}/${oferta.id}${oferta.opciones.length > 1 ? `?opcion=${elegida.id}` : ''}`);
    };

    return (
        <div className="flex min-h-screen flex-col bg-cream">
            <Navbar transparent />

            {/* ── HERO ── */}
            <section className="relative flex min-h-[62svh] items-center md:min-h-[78vh] overflow-hidden bg-ink text-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={`${IMG}/hero.webp`}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover object-[70%_center]"
                    fetchPriority="high"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/10" aria-hidden="true" />
                <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink/70 to-transparent" aria-hidden="true" />

                <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-12 pt-28 md:pb-20 md:pt-36 lg:px-8">
                    <div className="max-w-xl">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-gold">Navidad CIALO · 2026</p>
                        <h1 className="mt-4 font-[family-name:var(--font-italiana)] text-5xl leading-[1.05] md:text-7xl">
                            Regala bienestar
                            <span className="block italic text-goldlt">esta Navidad</span>
                        </h1>
                        <div className="mt-6 h-px w-20 bg-gold md:mt-8" aria-hidden="true" />
                        <p className="mt-6 max-w-md text-base font-light leading-relaxed text-white/75 md:mt-8 md:text-lg">
                            Gift cards y tratamientos seleccionados para regalar, o para regalarte, en Clínica CIALO, Los Ángeles.
                        </p>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                            <a
                                href="#promociones"
                                className="inline-flex items-center justify-center rounded-full bg-gold px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-ink transition-colors duration-300 hover:bg-white"
                            >
                                Ver promociones
                            </a>
                            <a
                                href={TIENDA_GIFTCARDS}
                                className="inline-flex items-center justify-center rounded-full border border-white/25 px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:border-gold hover:text-gold"
                            >
                                Comprar Gift Card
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

            {/* ── PROMOCIONES ── */}
            <section id="promociones" className="scroll-mt-16 py-10 md:scroll-mt-24 md:py-24">
                <div className="mx-auto max-w-7xl px-5 lg:px-8">
                    <div className="mx-auto max-w-2xl text-center">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-gold-dark">Promociones de Navidad</p>
                        <h2 className="mt-4 font-[family-name:var(--font-italiana)] text-4xl leading-tight text-ink md:text-5xl">
                            Para regalar o regalarte
                        </h2>
                        <p className="mt-5 font-light leading-relaxed text-olive">
                            Paga online, congela el precio y agenda después.{cierre ? ` Válidas hasta el ${cierre}.` : ''}
                        </p>
                    </div>

                    <nav className="-mx-5 mt-8 flex gap-x-7 overflow-x-auto border-b border-ink/10 px-5 [scrollbar-width:none] md:mx-0 md:mt-12 md:flex-wrap md:justify-center md:gap-x-8 md:px-0" aria-label="Categorías">
                        {categorias.map((c) => (
                            <button
                                key={c}
                                type="button"
                                onClick={() => setFiltro(c)}
                                className={`-mb-px shrink-0 whitespace-nowrap border-b-2 pb-3 pt-2 text-xs font-semibold uppercase tracking-[0.15em] transition-colors ${filtro === c ? 'border-gold text-ink' : 'border-transparent text-olive hover:text-ink'}`}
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

                    <div className="mt-8 grid gap-5 md:mt-12 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
                        {ofertasFiltradas.map((o) => {
                            const elegida = opcionElegida(o);
                            const descuento = textoDescuento(o.opciones);
                            const zonas = porZonas(o);
                            const insignia = o.etiqueta ?? (descuento ? `${descuento} off` : 'Precio Navidad');
                            return (
                                <article key={o.id} className="group grid grid-cols-[7.5rem_1fr] overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_rgba(27,26,24,0.06)] ring-1 ring-ink/5 transition-shadow duration-300 hover:shadow-xl md:flex md:flex-col">
                                    <div className="relative overflow-hidden md:aspect-[4/3]">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={o.imagen}
                                            alt=""
                                            className={`absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-105 ${o.imagenCompleta ? 'bg-white object-contain p-2 md:p-4' : 'object-cover'}`}
                                            loading="lazy"
                                        />
                                        {insignia && (
                                            <span className="absolute left-4 top-4 hidden rounded-full bg-white/90 md:block px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-ink backdrop-blur-sm">
                                                {insignia}
                                            </span>
                                        )}
                                    </div>
                                    <div className="min-w-0 p-4 md:px-7 md:pb-0 md:pt-7">
                                        {insignia && <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-gold-dark md:hidden">{insignia}</p>}
                                        <p className="hidden text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-dark md:block">
                                            {[o.categoria === o.nombre ? '' : o.categoria, o.duracion].filter(Boolean).join(' · ') || ' '}
                                        </p>
                                        <h3 className="font-[family-name:var(--font-italiana)] text-xl leading-snug text-ink md:mt-2 md:text-2xl">{o.nombre}</h3>
                                        <p className="mt-1.5 text-sm font-light leading-snug text-olive md:mt-2 md:leading-relaxed">{o.descripcion}</p>
                                        {o.incluye.length > 0 && <p className="mt-1.5 text-xs leading-snug text-ink/75 md:mt-2 md:text-sm">{o.incluye.join(' · ')}</p>}
                                    </div>
                                    <div className="col-span-2 px-4 pb-2 pt-4 md:mt-auto md:px-7 md:pb-7 md:pt-5">
                                        {o.opciones.length > 1 ? (
                                            <>
                                                <label htmlFor={`pack-${o.id}`} className="sr-only">
                                                    {o.etiquetaPacks ?? 'Elige una opción'}
                                                </label>
                                                <select
                                                    id={`pack-${o.id}`}
                                                    value={elegida?.id ?? ''}
                                                    onChange={(e) => setPackSeleccionado((prev) => ({ ...prev, [o.id]: e.target.value }))}
                                                    className="w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-base text-ink focus:border-gold focus:outline-none md:text-sm"
                                                >
                                                    <option value="" disabled>{o.etiquetaPacks ?? 'Elige una opción'}</option>
                                                    {zonas === null
                                                        ? o.opciones.map(opcionDeLista)
                                                        : zonas.map(([zona, opciones]) => (
                                                              <optgroup key={zona} label={zona}>
                                                                  {opciones.map(opcionDeLista)}
                                                              </optgroup>
                                                          ))}
                                                </select>
                                                <div className="mt-3 flex items-baseline gap-3 border-t border-ink/10 pt-3 md:mt-4 md:pt-4">
                                                    {elegida ? (
                                                        <Precio opcion={elegida} />
                                                    ) : (
                                                        <>
                                                            <span className="text-sm text-olive">Desde</span>
                                                            <Precio opcion={o.opciones.reduce((min, x) => (x.precio < min.precio ? x : min))} />
                                                        </>
                                                    )}
                                                </div>
                                            </>
                                        ) : (
                                            <div className="flex items-baseline gap-3 border-t border-ink/10 pt-3 md:pt-4">
                                                {elegida && <Precio opcion={elegida} />}
                                            </div>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => (elegida ? handleBuy(o) : abrirLista(o.id))}
                                            disabled={!vigente}
                                            className="mt-4 w-full rounded-full bg-ink py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:bg-gold disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/40"
                                        >
                                            {!vigente ? 'Finalizada' : elegida ? 'Comprar' : (o.etiquetaPacks ?? 'Elige una opción')}
                                        </button>
                                        <a
                                            href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, quiero consultar por la promo de Navidad: ${o.nombre}`)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-1 block py-2.5 text-center text-xs text-olive transition-colors hover:text-gold-dark"
                                        >
                                            Consultar por WhatsApp
                                        </a>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ── CONDICIONES ── */}
            <section className="border-y border-ink/10 bg-white py-12 md:py-16">
                <div className="mx-auto max-w-4xl px-5 lg:px-8">
                    <p className="text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-gold-dark">Condiciones</p>
                    <ul className="mt-8 grid gap-x-10 gap-y-3 text-sm font-light leading-relaxed text-olive md:grid-cols-2">
                        <li>Promociones válidas para compras online{cierre ? ` hasta el ${cierre} o` : ''} hasta agotar cupos.</li>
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

            {/* ── GIFT CARD ── */}
            <section className="py-14 md:py-24">
                <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 lg:gap-14 lg:grid-cols-2 lg:px-8">
                    <div className="relative">
                        <div className="absolute -left-4 -top-4 h-full w-full rounded-3xl border border-gold/30" aria-hidden="true" />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={`${IMG}/giftcard.webp`}
                            alt="Gift Card de Clínica CIALO con sobre y cinta dorada"
                            className="relative aspect-[4/3] w-full rounded-3xl lg:aspect-square object-cover shadow-xl"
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

                        <dl className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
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

            {/* ── CTA FINAL ── */}
            <section className="relative overflow-hidden bg-ink py-16 text-center text-white md:py-28">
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
                                Gift cards listas para regalar al instante y promociones de Navidad en tratamientos{cierre ? `, hasta el ${cierre}` : ''}.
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

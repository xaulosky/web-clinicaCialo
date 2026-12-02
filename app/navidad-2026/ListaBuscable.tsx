'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

export type OpcionLista = { id: string; nombre: string; detalle: string; grupo?: string };

type Props = {
    id: string;
    /** Qué se elige: rótulo para lectores de pantalla y texto mientras no hay nada elegido. */
    etiqueta: string;
    /** Las de un mismo grupo van seguidas. */
    opciones: OpcionLista[];
    valor: string | null;
    abierta: boolean;
    alAbrir: (abierta: boolean) => void;
    alElegir: (id: string) => void;
};

/** Sin tildes ni mayúsculas: «Gluteos» y «glúteos» son lo mismo. */
function plegar(texto: string): string {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Una lista con buscador, en vez de un `<select>`: se filtra por nombre o por grupo. En el celular empuja lo de abajo; en pantallas grandes flota, para no estirar las tarjetas vecinas. */
export default function ListaBuscable({ id, etiqueta, opciones, valor, abierta, alAbrir, alElegir }: Props) {
    const boton = useRef<HTMLButtonElement>(null);
    const elegida = opciones.find((o) => o.id === valor);

    const cerrar = (devolverFoco: boolean) => {
        alAbrir(false);
        if (devolverFoco) requestAnimationFrame(() => boton.current?.focus({ preventScroll: true }));
    };

    return (
        <div className="relative">
            <button
                ref={boton}
                id={abierta ? undefined : id}
                type="button"
                aria-haspopup="listbox"
                aria-expanded={false}
                aria-label={elegida ? `${etiqueta}: ${elegida.nombre}, ${elegida.detalle}` : etiqueta}
                onClick={() => alAbrir(true)}
                className={`${abierta ? 'hidden md:invisible md:flex' : 'flex'} w-full items-center gap-3 rounded-xl border border-ink/15 bg-cream px-4 py-3 text-left text-base text-ink transition-colors hover:border-gold md:text-sm`}
            >
                <Lupa />
                <span className="min-w-0 flex-1">{elegida?.nombre ?? etiqueta}</span>
                <svg className="h-4 w-4 shrink-0 text-olive" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {abierta && (
                <Panel
                    id={id}
                    etiqueta={etiqueta}
                    opciones={opciones}
                    valor={valor}
                    alCerrar={cerrar}
                    alElegir={(elegido) => {
                        alElegir(elegido);
                        cerrar(true);
                    }}
                />
            )}
        </div>
    );
}

type PropsPanel = Pick<Props, 'id' | 'etiqueta' | 'opciones' | 'valor' | 'alElegir'> & { alCerrar: (devolverFoco: boolean) => void };

function Panel({ id, etiqueta, opciones, valor, alCerrar, alElegir }: PropsPanel) {
    const [busqueda, setBusqueda] = useState('');
    const [activa, setActiva] = useState(() => Math.max(0, opciones.findIndex((o) => o.id === valor)));
    const caja = useRef<HTMLDivElement>(null);
    const entrada = useRef<HTMLInputElement>(null);
    const lista = useRef<HTMLUListElement>(null);

    const palabras = plegar(busqueda).split(/\s+/).filter(Boolean);
    // Buscando «axila», primero «Axilas» y después los packs que la nombran o los de su grupo.
    const lejania = (o: OpcionLista) => {
        const nombre = plegar(o.nombre);
        if (nombre.startsWith(palabras[0])) return 0;
        return palabras.every((p) => nombre.includes(p)) ? 1 : 2;
    };
    const filtradas =
        palabras.length === 0
            ? opciones
            : opciones
                  .filter((o) => palabras.every((p) => plegar(`${o.nombre} ${o.grupo ?? ''}`).includes(p)))
                  .sort((a, b) => lejania(a) - lejania(b));

    useEffect(() => {
        // Con el dedo no se enfoca: el teclado del celular taparía la lista.
        if (window.matchMedia('(pointer: fine)').matches) entrada.current?.focus({ preventScroll: true });
        caja.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, []);

    useEffect(() => {
        // Al soltar (`click`) y no al apretar: cerrarla mueve lo de abajo y el toque caería en otro lado.
        const afuera = (e: MouseEvent) => {
            const tarjeta = caja.current?.closest('article') ?? caja.current;
            if (!tarjeta?.contains(e.target as Node)) alCerrar(false);
        };
        document.addEventListener('click', afuera, true);
        return () => document.removeEventListener('click', afuera, true);
    }, [alCerrar]);

    // La opción resaltada, siempre a la vista dentro de la lista (sin mover la página).
    useEffect(() => {
        const caja = lista.current;
        const fila = caja?.querySelector<HTMLElement>('[data-activa="true"]');
        if (!caja || !fila) return;
        if (fila.offsetTop < caja.scrollTop) caja.scrollTop = fila.offsetTop;
        else if (fila.offsetTop + fila.offsetHeight > caja.scrollTop + caja.clientHeight) caja.scrollTop = fila.offsetTop + fila.offsetHeight - caja.clientHeight;
    }, [activa, busqueda]);

    const alTeclear = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            alCerrar(true);
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const paso = e.key === 'ArrowDown' ? 1 : -1;
            if (filtradas.length > 0) setActiva((i) => (i + paso + filtradas.length) % filtradas.length);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const fila = filtradas[activa];
            if (fila) alElegir(fila.id);
        } else if (e.key === 'Tab') {
            alCerrar(false);
        }
    };

    return (
        <div ref={caja} className="scroll-mb-6 scroll-mt-28 overflow-hidden rounded-xl border border-gold bg-white md:absolute md:inset-x-0 md:top-0 md:shadow-xl">
            <div className="flex items-center gap-3 border-b border-ink/10 bg-cream px-4">
                <Lupa />
                <input
                    ref={entrada}
                    id={id}
                    type="text"
                    role="combobox"
                    aria-expanded
                    aria-controls={`${id}-lista`}
                    aria-autocomplete="list"
                    aria-activedescendant={filtradas[activa] ? `${id}-${filtradas[activa].id}` : undefined}
                    aria-label={`${etiqueta}: escribe para buscar`}
                    placeholder="Escribe para buscar"
                    autoComplete="off"
                    spellCheck={false}
                    value={busqueda}
                    onChange={(e) => {
                        setBusqueda(e.target.value);
                        setActiva(0);
                    }}
                    onKeyDown={alTeclear}
                    className="min-w-0 flex-1 bg-transparent py-3 text-base text-ink outline-none! placeholder:text-olive/70 md:text-sm"
                />
                <button type="button" onClick={() => alCerrar(true)} aria-label="Cerrar la lista" className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center text-olive hover:text-ink">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {filtradas.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-olive" role="status">
                    No encontramos «{busqueda.trim()}». Prueba con otra palabra.
                </p>
            ) : (
                <ul ref={lista} id={`${id}-lista`} role="listbox" aria-label={etiqueta} className="relative max-h-72 overflow-y-auto overscroll-contain py-1">
                    {filtradas.map((o, i) => (
                        <li key={o.id} role="presentation">
                            {palabras.length === 0 && o.grupo && o.grupo !== filtradas[i - 1]?.grupo && (
                                <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-dark">{o.grupo}</p>
                            )}
                            <div
                                id={`${id}-${o.id}`}
                                role="option"
                                aria-selected={o.id === valor}
                                data-activa={i === activa}
                                onClick={() => alElegir(o.id)}
                                onPointerMove={() => i !== activa && setActiva(i)}
                                className={`flex cursor-pointer items-center justify-between gap-4 px-4 py-3 text-sm text-ink ${i === activa ? 'bg-cream' : ''} ${o.id === valor ? 'font-semibold' : ''}`}
                            >
                                <span className="min-w-0">{o.nombre}</span>
                                <span className="shrink-0 tabular-nums text-olive">{o.detalle}</span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function Lupa() {
    return (
        <svg className="h-4 w-4 shrink-0 text-olive" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
    );
}

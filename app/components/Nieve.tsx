'use client';

// Nieve suave para la temporada navideña: copos dorados y blancos que caen detrás del
// contenido. Solo en el navegador y dentro de la temporada (src/lib/temporada.ts);
// no se anima si el visitante pidió reducir movimiento (globals.css).

import { useSyncExternalStore } from 'react';
import { esTemporadaNavidad } from '@/lib/temporada';

const COPOS = 28;

// Valores fijos por copo (no aleatorios) para que el resultado sea estable entre renders.
const copos = Array.from({ length: COPOS }, (_, i) => ({
    left: (i * 37) % 100,
    size: 3 + (i % 4),
    duracion: 9 + ((i * 7) % 9),
    retraso: -((i * 13) % 17),
    deriva: ((i % 5) - 2) * 12,
    dorado: i % 3 === 0,
}));

export default function Nieve() {
    const visible = useSyncExternalStore(() => () => {}, () => esTemporadaNavidad(), () => false);
    if (!visible) return null;

    return (
        <div className="nieve pointer-events-none absolute inset-0 z-[1] overflow-hidden" aria-hidden="true">
            {copos.map((c, i) => (
                <span
                    key={i}
                    className={`nieve-copo absolute -top-3 rounded-full ${c.dorado ? 'bg-goldlt/80' : 'bg-white/75'}`}
                    style={
                        {
                            left: `${c.left}%`,
                            width: `${c.size}px`,
                            height: `${c.size}px`,
                            animationDuration: `${c.duracion}s`,
                            animationDelay: `${c.retraso}s`,
                            '--deriva': `${c.deriva}px`,
                        } as React.CSSProperties
                    }
                />
            ))}
        </div>
    );
}

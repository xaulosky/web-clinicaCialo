'use client';

// Agenda de ClíniOS dentro de la página (?incrustado=1). En ese modo ClíniOS
// avisa el alto de su contenido, así el marco crece con cada paso y no queda
// con doble scroll; el pago se abre fuera del recuadro.

import { useEffect, useRef, useState } from 'react';
import { trackLead } from '@/lib/fbpixel';

const ALTO_INICIAL = 720;
// El alto que avisa ClíniOS queda justo y deja una barra de desplazamiento.
const MARGEN = 24;
const ALTO_MAXIMO = 5000;

interface Props {
    agendaUrl: string;
    title: string;
}

export default function AgendaIncrustada({ agendaUrl, title }: Props) {
    const marco = useRef<HTMLIFrameElement>(null);
    const [alto, setAlto] = useState(ALTO_INICIAL);

    useEffect(() => {
        const origen = new URL(agendaUrl).origin;
        const alRecibir = (e: MessageEvent) => {
            if (e.origin !== origen || e.source !== marco.current?.contentWindow) return;
            const { tipo, alto: nuevo } = (e.data ?? {}) as { tipo?: string; alto?: number };
            if (tipo !== 'clinios:alto' || typeof nuevo !== 'number') return;
            // Nunca avisa menos que el alto actual del marco: si es igual, ya cabe.
            setAlto((actual) => (nuevo > actual ? Math.min(nuevo + MARGEN, ALTO_MAXIMO) : actual));
        };
        // Los clics dentro del marco no llegan a esta página: el primero se nota
        // porque el foco pasa al marco. Equivale al clic en "Ver horas disponibles".
        let contado = false;
        const alPerderFoco = () => {
            if (contado || document.activeElement !== marco.current) return;
            contado = true;
            trackLead({ source: 'reserva_online', content_name: title });
        };
        window.addEventListener('message', alRecibir);
        window.addEventListener('blur', alPerderFoco);
        return () => {
            window.removeEventListener('message', alRecibir);
            window.removeEventListener('blur', alPerderFoco);
        };
    }, [agendaUrl, title]);

    return (
        <div className="px-2 pb-6 sm:px-6" data-agenda-incrustada>
            <iframe
                ref={marco}
                src={`${agendaUrl}?incrustado=1`}
                title={title}
                width="100%"
                height={alto}
                style={{ border: 0, display: 'block' }}
                loading="lazy"
                allow="payment"
            />
            <p className="mt-3 text-center text-sm text-olive">
                ¿No ves la agenda?{' '}
                <a href={agendaUrl} className="font-semibold text-gold-dark underline underline-offset-2">
                    Ábrela en una página aparte
                </a>
            </p>
        </div>
    );
}

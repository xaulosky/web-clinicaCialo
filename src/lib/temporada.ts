// Temporada navideña: decoración y accesos a la campaña que se encienden y apagan solos
// según la fecha del visitante, sin tener que volver a publicar el sitio.

/** Nieve y detalles navideños. */
const DECORACION_DESDE = new Date("2026-12-01T00:00:00-03:00");
const DECORACION_HASTA = new Date("2027-01-06T23:59:59-03:00");

/** Cierre de las promociones de /navidad-2026 (mismo que la página). */
export const PROMOS_NAVIDAD_HASTA = new Date("2026-12-24T23:59:59-03:00");

export const esTemporadaNavidad = (ahora = new Date()) => ahora >= DECORACION_DESDE && ahora <= DECORACION_HASTA;

export const promosNavidadVigentes = (ahora = new Date()) => ahora >= DECORACION_DESDE && ahora <= PROMOS_NAVIDAD_HASTA;

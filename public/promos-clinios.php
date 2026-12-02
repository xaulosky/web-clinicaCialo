<?php
/**
 * Las promociones a la venta en ClíniOS (Configuración › Promociones web), para
 * que /navidad-2026/ muestre siempre los precios de allá. Es información pública.
 *
 * Se guarda 60 segundos; si ClíniOS no responde, se entrega lo último leído
 * (hasta un día) y si no hay nada, 503: la página muestra los valores que trae.
 */
const ORIGEN = 'https://reservas.clinios.cl/api/publico/cialo/promociones';
const GUARDADO = __DIR__ . '/.promos-clinios.json';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('Expires: 0');

$edad = is_file(GUARDADO) ? time() - filemtime(GUARDADO) : PHP_INT_MAX;
if ($edad < 60) {
    readfile(GUARDADO);
    exit;
}

$ch = curl_init(ORIGEN);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 4,
    CURLOPT_TIMEOUT => 6,
]);
$texto = curl_exec($ch);
$estado = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$datos = is_string($texto) ? json_decode($texto, true) : null;

if ($estado === 200 && is_array($datos) && is_array($datos['promociones'] ?? null)) {
    // Se escribe aparte y se cambia de una vez: nadie lee un archivo a medias.
    $temporal = GUARDADO . '.' . getmypid();
    if (@file_put_contents($temporal, $texto) !== false) {
        @rename($temporal, GUARDADO);
    }
    echo $texto;
    exit;
}

if ($edad < 86400) {
    readfile(GUARDADO);
    exit;
}

http_response_code(503);
echo '{"promociones":null}';

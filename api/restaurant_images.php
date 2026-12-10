
<?php
require_once __DIR__ . '/../config/supabase.php';

header('Content-Type: application/json');

function response($success, $message, $data = null, $status = 200) {
    http_response_code($status);

    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data' => $data
    ], JSON_PRETTY_PRINT);

    exit;
}

// Hanya menerima GET
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    response(false, 'Gunakan metode GET', null, 405);
}

// Ambil ID restoran
$restaurant_id = $_GET['restaurant_id'] ?? null;

if (
    !$restaurant_id ||
    !ctype_digit((string) $restaurant_id) ||
    (int) $restaurant_id <= 0
) {
    response(false, 'ID restoran tidak valid', null, 400);
}

// URL Supabase
$url = rtrim(SUPABASE_URL, '/') .
    '/rest/v1/restaurant_images?restaurant_id=eq.' .
    (int) $restaurant_id .
    '&select=*&order=sort_order.asc';

$ch = curl_init($url);

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'apikey: ' . SUPABASE_KEY,
        'Authorization: Bearer ' . SUPABASE_KEY,
        'Accept: application/json'
    ],
    CURLOPT_TIMEOUT => 15
]);

$result = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if ($result === false) {
    curl_close($ch);
    response(false, 'Gagal menghubungi Supabase', null, 500);
}

curl_close($ch);

$data = json_decode($result, true);

if ($status < 200 || $status >= 300) {
    response(false, 'Gagal mengambil gambar restoran', $data, $status);
}

response(true, 'Data gambar restoran berhasil diambil', $data);
?>

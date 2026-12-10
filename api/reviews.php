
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
$restaurantId = $_GET['restaurant_id'] ?? null;

// Validasi ID restoran
if (
    !is_string($restaurantId) ||
    !ctype_digit($restaurantId) ||
    (int) $restaurantId < 1
) {
    response(false, 'ID restoran tidak valid', null, 400);
}

// URL Supabase
$url = rtrim(SUPABASE_URL, '/') .
    '/rest/v1/reviews?restaurant_id=eq.' .
    rawurlencode($restaurantId) .
    '&select=id,reservation_id,restaurant_id,rating,comment,created_at' .
    '&order=created_at.desc';

// Request ke Supabase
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

// Periksa respons Supabase
if ($status < 200 || $status >= 300) {
    response(false, 'Gagal mengambil data ulasan', null, 502);
}

$data = json_decode($result, true);

if (!is_array($data)) {
    response(false, 'Respons data ulasan tidak valid', null, 502);
}

response(true, 'Data ulasan berhasil diambil', $data);
?>

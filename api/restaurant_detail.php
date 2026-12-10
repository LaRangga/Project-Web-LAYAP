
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

// Ambil ID restoran dari URL
$id = $_GET['id'] ?? null;

if (!$id || !ctype_digit((string) $id) || (int) $id <= 0) {
    response(false, 'ID restoran tidak valid', null, 400);
}

// Buat URL Supabase
$url = rtrim(SUPABASE_URL, '/') .
    '/rest/v1/restaurants?id=eq.' . (int) $id . '&select=*';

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
$error = curl_error($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if ($result === false) {
    curl_close($ch);
    response(false, 'Gagal menghubungi Supabase', null, 500);
}

curl_close($ch);

$data = json_decode($result, true);

if ($status < 200 || $status >= 300) {
    response(false, 'Gagal mengambil detail restoran', $data, $status);
}

if (empty($data)) {
    response(false, 'Restoran tidak ditemukan', null, 404);
}

response(true, 'Detail restoran berhasil diambil', $data[0]);
?>

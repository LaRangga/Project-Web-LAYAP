
<?php
require_once __DIR__ . '/../config/supabase.php';
require_once __DIR__ . '/../config/auth.php';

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

// Periksa login
$user = require_login();

// Ambil reservasi milik pengguna yang sedang login
$url = rtrim(SUPABASE_URL, '/') .
    '/rest/v1/reservations?select=*&finder_id=eq.' .
    rawurlencode($user['id']) .
    '&order=created_at.desc';

$ch = curl_init($url);

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'apikey: ' . SUPABASE_SECRET_KEY,
        'Authorization: Bearer ' . SUPABASE_SECRET_KEY,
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
    response(false, 'Gagal mengambil data reservasi', $data, $status);
}

response(true, 'Data reservasi berhasil diambil', $data);
?>

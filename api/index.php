
<?php

header('Content-Type: application/json');

require_once __DIR__ . '/../config/supabase.php';

// URL untuk mengecek pengaturan Supabase Auth
$url = rtrim(SUPABASE_URL, '/') . '/auth/v1/settings';

// Inisialisasi cURL
$ch = curl_init($url);

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'apikey: ' . SUPABASE_KEY,
        'Accept: application/json'
    ],
    CURLOPT_TIMEOUT => 15
]);

$result = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);

// Periksa kegagalan koneksi
if ($result === false) {
    curl_close($ch);

    http_response_code(500);

    echo json_encode([
        'success' => false,
        'message' => 'Gagal menghubungi Supabase'
    ], JSON_PRETTY_PRINT);

    exit;
}

curl_close($ch);

// Periksa respons Supabase
if ($status < 200 || $status >= 300) {
    http_response_code(502);

    echo json_encode([
        'success' => false,
        'message' => 'Supabase merespons dengan error',
        'supabase_status' => $status
    ], JSON_PRETTY_PRINT);

    exit;
}

// Koneksi berhasil
http_response_code(200);

echo json_encode([
    'success' => true,
    'message' => 'Backend berhasil terhubung ke Supabase',
    'supabase_status' => $status
], JSON_PRETTY_PRINT);

?>

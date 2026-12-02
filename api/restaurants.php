
<?php
require_once __DIR__ . '/../config/supabase.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Gunakan metode GET',
        'data' => null
    ]);
    exit;
}

$url = rtrim(SUPABASE_URL, '/') .
    '/rest/v1/restaurants?select=*&status=eq.active&order=created_at.desc';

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

curl_close($ch);

if ($result === false) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Gagal menghubungi Supabase',
        'data' => null
    ]);
    curl_close($ch);
    exit;
}

$data = json_decode($result, true);

if ($status < 200 || $status >= 300) {
    http_response_code($status);
    echo json_encode([
        'success' => false,
        'message' => 'Gagal mengambil data restoran',
        'data' => $data
    ]);
    exit;
}

echo json_encode([
    'success' => true,
    'message' => 'Data restoran berhasil diambil',
    'data' => $data
], JSON_PRETTY_PRINT);
?>

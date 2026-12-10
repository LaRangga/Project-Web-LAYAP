<?php
require_once __DIR__ . '/../config/supabase.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Gunakan metode GET', 'data' => null]);
    exit;
}

// Gunakan service-role key hanya di sisi server agar pembacaan restoran aktif
// tidak terhalang RLS. Jangan pernah mengirim key ini ke JavaScript/frontend.
$url = rtrim(SUPABASE_URL, '/') .
    '/rest/v1/restaurants?select=*&status=eq.active&order=created_at.desc';

$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'apikey: ' . SUPABASE_SECRET_KEY,
        'Authorization: Bearer ' . SUPABASE_SECRET_KEY,
        'Accept: application/json'
    ],
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_TIMEOUT => 15
]);

$result = curl_exec($ch);
$error = curl_error($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($result === false) {
    http_response_code(502);
    echo json_encode(['success' => false, 'message' => 'Gagal menghubungi Supabase: ' . $error, 'data' => null]);
    exit;
}

$data = json_decode($result, true);
if ($status < 200 || $status >= 300) {
    http_response_code(502);
    echo json_encode(['success' => false, 'message' => 'Gagal mengambil data restoran dari Supabase', 'data' => $data]);
    exit;
}

echo json_encode([
    'success' => true,
    'message' => 'Data restoran berhasil diambil',
    'data' => is_array($data) ? $data : []
], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
?>

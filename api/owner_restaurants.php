<?php
require_once __DIR__ . '/../config/supabase.php';
require_once __DIR__ . '/../config/auth.php';
header('Content-Type: application/json');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Gunakan metode GET', 'data' => null]);
    exit;
}
$user = require_login();
if ($user['role'] !== 'owner') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Hanya owner yang dapat melihat restoran miliknya', 'data' => null]);
    exit;
}
$url = rtrim(SUPABASE_URL, '/') . '/rest/v1/restaurants?select=*&owner_id=eq.' . rawurlencode($user['id']) . '&order=created_at.desc';
$ch = curl_init($url);
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => [
    'apikey: ' . SUPABASE_SECRET_KEY,
    'Authorization: Bearer ' . SUPABASE_SECRET_KEY,
    'Accept: application/json'
], CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 15]);
$result = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
if ($result === false) {
    curl_close($ch);
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Gagal menghubungi Supabase', 'data' => null]);
    exit;
}
curl_close($ch);
$data = json_decode($result, true);
if ($status < 200 || $status >= 300) {
    http_response_code(502);
    echo json_encode(['success' => false, 'message' => 'Gagal mengambil restoran Owner', 'data' => $data]);
    exit;
}
echo json_encode(['success' => true, 'message' => 'Data restoran Owner berhasil diambil', 'data' => is_array($data) ? $data : []], JSON_PRETTY_PRINT);
?>

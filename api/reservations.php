<?php
require_once __DIR__ . '/../config/supabase.php';
require_once __DIR__ . '/../config/auth.php';
header('Content-Type: application/json');
function response($success, $message, $data = null, $status = 200) {
    http_response_code($status);
    echo json_encode(['success' => $success, 'message' => $message, 'data' => $data], JSON_PRETTY_PRINT);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'GET') response(false, 'Gunakan metode GET', null, 405);
$user = require_login();
$base = rtrim(SUPABASE_URL, '/') . '/rest/v1';
$headers = ['apikey: ' . SUPABASE_SECRET_KEY, 'Authorization: Bearer ' . SUPABASE_SECRET_KEY, 'Accept: application/json'];
function getSupabaseRows($url, $headers) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => $headers, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 15]);
    $body = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    if ($body === false) { curl_close($ch); return [0, null]; }
    curl_close($ch); return [$status, json_decode($body, true)];
}
if ($user['role'] === 'finder') {
    $url = $base . '/reservations?select=*&finder_id=eq.' . rawurlencode($user['id']) . '&order=created_at.desc';
} elseif ($user['role'] === 'owner') {
    [$restaurantStatus, $restaurants] = getSupabaseRows($base . '/restaurants?select=id&owner_id=eq.' . rawurlencode($user['id']), $headers);
    if ($restaurantStatus === 0) response(false, 'Gagal menghubungi Supabase', null, 500);
    if ($restaurantStatus < 200 || $restaurantStatus >= 300 || !is_array($restaurants)) response(false, 'Gagal mengambil restoran milik owner', $restaurants, 502);
    $ids = array_values(array_filter(array_map(fn($r) => (int)($r['id'] ?? 0), $restaurants), fn($id) => $id > 0));
    if (!$ids) response(true, 'Belum ada reservasi', []);
    $url = $base . '/reservations?select=*&restaurant_id=in.(' . implode(',', $ids) . ')&order=created_at.desc';
} else {
    response(false, 'Role tidak memiliki akses reservasi', null, 403);
}
[$status, $data] = getSupabaseRows($url, $headers);
if ($status === 0) response(false, 'Gagal menghubungi Supabase', null, 500);
if ($status < 200 || $status >= 300) response(false, 'Gagal mengambil data reservasi', $data, 502);
response(true, 'Data reservasi berhasil diambil', is_array($data) ? $data : []);
?>

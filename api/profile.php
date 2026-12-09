<?php
require_once __DIR__ . '/../config/supabase.php';
require_once __DIR__ . '/../config/auth.php';
header('Content-Type: application/json');
function profile_response($success, $message, $data = null, $status = 200) {
    http_response_code($status);
    echo json_encode(['success'=>$success, 'message'=>$message, 'data'=>$data], JSON_PRETTY_PRINT);
    exit;
}
$user = require_login();
$base = rtrim(SUPABASE_URL, '/') . '/rest/v1/users?id=eq.' . rawurlencode($user['id']) . '&select=id,full_name,email,phone,role,created_at';
$headers = ['apikey: ' . SUPABASE_SECRET_KEY, 'Authorization: Bearer ' . SUPABASE_SECRET_KEY, 'Accept: application/json'];
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $ch = curl_init($base);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER=>true, CURLOPT_HTTPHEADER=>$headers, CURLOPT_CONNECTTIMEOUT=>10, CURLOPT_TIMEOUT=>15]);
    $body = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    if ($body === false) { curl_close($ch); profile_response(false, 'Gagal menghubungi Supabase', null, 500); }
    curl_close($ch); $rows = json_decode($body, true);
    if ($status < 200 || $status >= 300 || !is_array($rows)) profile_response(false, 'Gagal mengambil profil pengguna', null, 502);
    if (empty($rows[0])) profile_response(false, 'Data profil tidak ditemukan', null, 404);
    profile_response(true, 'Profil berhasil diambil', $rows[0]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'PATCH' && $_SERVER['REQUEST_METHOD'] !== 'POST') profile_response(false, 'Gunakan metode GET atau PATCH', null, 405);
$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) profile_response(false, 'Format JSON tidak valid', null, 400);
$name = trim((string)($input['full_name'] ?? ''));
$phone = trim((string)($input['phone'] ?? ''));
if ($name === '' || mb_strlen($name) > 150) profile_response(false, 'Nama wajib diisi dan maksimal 150 karakter', null, 400);
if (strlen($phone) > 30) profile_response(false, 'Nomor telepon maksimal 30 karakter', null, 400);
$ch = curl_init($base);
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER=>true, CURLOPT_CUSTOMREQUEST=>'PATCH', CURLOPT_POSTFIELDS=>json_encode(['full_name'=>$name, 'phone'=>$phone !== '' ? $phone : null]), CURLOPT_HTTPHEADER=>array_merge($headers, ['Content-Type: application/json', 'Prefer: return=representation']), CURLOPT_CONNECTTIMEOUT=>10, CURLOPT_TIMEOUT=>15]);
$body = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
if ($body === false) { curl_close($ch); profile_response(false, 'Gagal menghubungi Supabase', null, 500); }
curl_close($ch); $rows = json_decode($body, true);
if ($status < 200 || $status >= 300) profile_response(false, 'Gagal memperbarui profil', null, 502);
if (empty($rows[0])) profile_response(false, 'Data profil tidak ditemukan', null, 404);
profile_response(true, 'Profil berhasil diperbarui', $rows[0]);
?>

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

// Hanya menerima PATCH atau POST
if (
    $_SERVER['REQUEST_METHOD'] !== 'PATCH' &&
    $_SERVER['REQUEST_METHOD'] !== 'POST'
) {
    response(false, 'Gunakan metode PATCH atau POST', null, 405);
}

// Periksa login
$user = require_login();

// Ambil data JSON
$input = json_decode(file_get_contents('php://input'), true);

if (!is_array($input) || !isset($input['notification_id'])) {
    response(false, 'ID notifikasi wajib diisi', null, 400);
}

// Validasi UUID notifikasi
$notificationId = $input['notification_id'];

if (
    !is_string($notificationId) ||
    !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $notificationId)
) {
    response(false, 'ID notifikasi tidak valid', null, 400);
}

// Update hanya notifikasi milik pengguna yang login
$url = rtrim(SUPABASE_URL, '/') .
    '/rest/v1/notifications?id=eq.' .
    rawurlencode($notificationId) .
    '&user_id=eq.' . rawurlencode($user['id']);

$ch = curl_init($url);

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CUSTOMREQUEST => 'PATCH',
    CURLOPT_POSTFIELDS => json_encode([
        'is_read' => true
    ]),
    CURLOPT_HTTPHEADER => [
        'apikey: ' . SUPABASE_SECRET_KEY,
        'Authorization: Bearer ' . SUPABASE_SECRET_KEY,
        'Content-Type: application/json',
        'Accept: application/json',
        'Prefer: return=representation'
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

// Periksa status respons Supabase
if ($status < 200 || $status >= 300) {
    response(false, 'Gagal memperbarui notifikasi', $data, 502);
}

// Periksa hasil update
if (!is_array($data) || empty($data)) {
    response(false, 'Notifikasi tidak ditemukan atau bukan milik Anda', null, 404);
}

response(true, 'Notifikasi berhasil ditandai sudah dibaca', $data);
?>

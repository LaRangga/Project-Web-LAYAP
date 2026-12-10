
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

if (!is_array($input) || !isset($input['id'])) {
    response(false, 'ID reservasi wajib diisi', null, 400);
}

// Validasi UUID reservasi
$reservationId = $input['id'];

if (
    !is_string($reservationId) ||
    !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $reservationId)
) {
    response(false, 'ID reservasi tidak valid', null, 400);
}

// Update hanya reservasi milik pengguna yang masih pending
$url = rtrim(SUPABASE_URL, '/') .
    '/rest/v1/reservations?id=eq.' . rawurlencode($reservationId) .
    '&finder_id=eq.' . rawurlencode($user['id']) .
    '&status=eq.pending';

$ch = curl_init($url);

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CUSTOMREQUEST => 'PATCH',
    CURLOPT_POSTFIELDS => json_encode([
        'status' => 'cancelled'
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

if ($status < 200 || $status >= 300) {
    response(false, 'Gagal membatalkan reservasi', $data, $status);
}

if (empty($data)) {
    response(false, 'Reservasi tidak ditemukan atau tidak dapat dibatalkan', null, 404);
}

response(true, 'Reservasi berhasil dibatalkan', $data);
?>

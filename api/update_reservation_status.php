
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

// Hanya owner yang boleh memproses reservasi
if ($user['role'] !== 'owner') {
    response(false, 'Hanya owner yang dapat memproses reservasi', null, 403);
}

// Ambil data JSON
$input = json_decode(file_get_contents('php://input'), true);

if (
    !is_array($input) ||
    !isset($input['reservation_id']) ||
    !isset($input['status'])
) {
    response(false, 'ID reservasi dan status wajib diisi', null, 400);
}

// Validasi UUID
$reservationId = $input['reservation_id'];

if (
    !is_string($reservationId) ||
    !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $reservationId)
) {
    response(false, 'ID reservasi tidak valid', null, 400);
}

// Validasi status
$newStatus = $input['status'];

if (!in_array($newStatus, ['confirmed', 'rejected'], true)) {
    response(false, 'Status hanya boleh confirmed atau rejected', null, 400);
}

// Validasi catatan owner
$notes = $input['owner_response_notes'] ?? null;

if ($notes !== null && !is_string($notes)) {
    response(false, 'Format catatan tidak valid', null, 400);
}

if ($notes !== null && mb_strlen($notes) > 1000) {
    response(false, 'Catatan maksimal 1000 karakter', null, 400);
}

// Fungsi request Supabase
function supabaseRequest($url, $method = 'GET', $body = null) {
    $headers = [
        'apikey: ' . SUPABASE_SECRET_KEY,
        'Authorization: Bearer ' . SUPABASE_SECRET_KEY,
        'Accept: application/json'
    ];

    $options = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_TIMEOUT => 15
    ];

    if ($body !== null) {
        $options[CURLOPT_POSTFIELDS] = json_encode($body);
        $options[CURLOPT_HTTPHEADER][] = 'Content-Type: application/json';
        $options[CURLOPT_HTTPHEADER][] = 'Prefer: return=representation';
    }

    $ch = curl_init($url);
    curl_setopt_array($ch, $options);

    $result = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);

    if ($result === false) {
        curl_close($ch);

        return [
            'success' => false,
            'status' => 0,
            'result' => null
        ];
    }

    curl_close($ch);

    return [
        'success' => true,
        'status' => $status,
        'result' => $result
    ];
}

// Base URL Supabase
$baseUrl = rtrim(SUPABASE_URL, '/') . '/rest/v1';

// Cari reservasi
$reservationUrl = $baseUrl .
    '/reservations?select=id,restaurant_id,status&id=eq.' .
    rawurlencode($reservationId);

$reservationResponse = supabaseRequest($reservationUrl);

if (!$reservationResponse['success']) {
    response(false, 'Gagal menghubungi Supabase', null, 500);
}

if ($reservationResponse['status'] !== 200) {
    response(false, 'Gagal mengambil data reservasi', null, 502);
}

$reservationData = json_decode($reservationResponse['result'], true);

if (!is_array($reservationData)) {
    response(false, 'Respons data reservasi tidak valid', null, 502);
}

if (empty($reservationData)) {
    response(false, 'Reservasi tidak ditemukan', null, 404);
}

$reservation = $reservationData[0];

// Pastikan reservasi masih pending
if ($reservation['status'] !== 'pending') {
    response(false, 'Reservasi ini sudah diproses', null, 409);
}

// Periksa kepemilikan restoran
$ownerUrl = $baseUrl .
    '/restaurants?select=id&id=eq.' .
    rawurlencode((string) $reservation['restaurant_id']) .
    '&owner_id=eq.' . rawurlencode($user['id']);

$ownerResponse = supabaseRequest($ownerUrl);

if (!$ownerResponse['success']) {
    response(false, 'Gagal menghubungi Supabase', null, 500);
}

if ($ownerResponse['status'] !== 200) {
    response(false, 'Gagal memeriksa kepemilikan restoran', null, 502);
}

$ownerData = json_decode($ownerResponse['result'], true);

if (!is_array($ownerData)) {
    response(false, 'Respons kepemilikan restoran tidak valid', null, 502);
}

if (empty($ownerData)) {
    response(false, 'Anda bukan pemilik restoran ini', null, 403);
}

// Update status, hanya jika masih pending
$updateUrl = $baseUrl .
    '/reservations?id=eq.' . rawurlencode($reservationId) .
    '&status=eq.pending';

$updateData = [
    'status' => $newStatus,
    'owner_response_notes' => $notes
];

$updateResponse = supabaseRequest(
    $updateUrl,
    'PATCH',
    $updateData
);

if (!$updateResponse['success']) {
    response(false, 'Gagal menghubungi Supabase', null, 500);
}

if (
    $updateResponse['status'] < 200 ||
    $updateResponse['status'] >= 300
) {
    response(false, 'Gagal memperbarui status reservasi', null, 502);
}

$updatedData = json_decode($updateResponse['result'], true);

if (!is_array($updatedData) || empty($updatedData)) {
    response(false, 'Reservasi tidak dapat diperbarui', null, 409);
}

response(true, 'Status reservasi berhasil diperbarui', $updatedData);
?>

<?php
require_once __DIR__ . '/../config/supabase.php';
require_once __DIR__ . '/../config/auth.php';

header('Content-Type: application/json; charset=utf-8');

function send_response($success, $message, $data = null, $status = 200) {
    http_response_code($status);
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data' => $data
    ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    send_response(false, 'Gunakan metode POST.', null, 405);
}

$user = require_login();
if (($user['role'] ?? '') !== 'owner') {
    send_response(false, 'Hanya akun Owner yang dapat menambahkan restoran.', null, 403);
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    send_response(false, 'Format data tidak valid.', null, 400);
}

$name = trim((string)($input['name'] ?? ''));
$cuisine = trim((string)($input['cuisine_type'] ?? ''));
$description = trim((string)($input['description'] ?? ''));
$address = trim((string)($input['address'] ?? ''));
$phone = trim((string)($input['contact_phone'] ?? ''));
$email = strtolower(trim((string)($input['contact_email'] ?? '')));
$rules = trim((string)($input['reservation_rules'] ?? ''));
$totalSeats = filter_var($input['estimated_seat_capacity'] ?? null, FILTER_VALIDATE_INT);
$availableSeats = filter_var($input['estimated_available_seats'] ?? null, FILTER_VALIDATE_INT);
$maxSeats = filter_var($input['max_seats_per_reservation'] ?? 6, FILTER_VALIDATE_INT);
$maxDuration = filter_var($input['max_duration_minutes'] ?? 120, FILTER_VALIDATE_INT);
$gracePeriod = filter_var($input['grace_period_minutes'] ?? 15, FILTER_VALIDATE_INT);

if ($name === '' || $address === '' || $totalSeats === false || $totalSeats < 1) {
    send_response(false, 'Nama, alamat, dan total kursi wajib diisi dengan benar.', null, 400);
}
if ($availableSeats === false || $availableSeats < 0 || $availableSeats > $totalSeats) {
    send_response(false, 'Kursi tersedia harus antara 0 dan total kursi.', null, 400);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    send_response(false, 'Format email restoran tidak valid.', null, 400);
}
if ($maxSeats === false || $maxSeats < 1 || $maxSeats > $totalSeats ||
    $maxDuration === false || $maxDuration < 1 ||
    $gracePeriod === false || $gracePeriod < 0) {
    send_response(false, 'Pengaturan reservasi tidak valid.', null, 400);
}
if (mb_strlen($name) > 150 || mb_strlen($address) > 1000 || mb_strlen($description) > 5000 ||
    mb_strlen($cuisine) > 100 || mb_strlen($phone) > 40 || mb_strlen($email) > 254 || mb_strlen($rules) > 5000) {
    send_response(false, 'Ada informasi yang melebihi batas karakter.', null, 400);
}

// Kolom mengikuti skema tabel restaurants yang digunakan project LAYAP.
// owner_id selalu diambil dari session, bukan dari input browser.
$payload = [
    'owner_id' => $user['id'],
    'name' => $name,
    'description' => $description !== '' ? $description : null,
    'address' => $address,
    'contact_phone' => $phone !== '' ? $phone : null,
    'contact_email' => $email !== '' ? $email : null,
    'reservation_rules' => $rules !== '' ? $rules : null,
    'estimated_seat_capacity' => $totalSeats,
    'status' => 'active',
    'cuisine_type' => $cuisine !== '' ? $cuisine : null,
    'estimated_available_seats' => $availableSeats,
    'max_seats_per_reservation' => $maxSeats,
    'max_duration_minutes' => $maxDuration,
    'grace_period_minutes' => $gracePeriod
];

$url = rtrim(SUPABASE_URL, '/') . '/rest/v1/restaurants?select=*';
$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($payload),
    CURLOPT_HTTPHEADER => [
        'apikey: ' . SUPABASE_SECRET_KEY,
        'Authorization: Bearer ' . SUPABASE_SECRET_KEY,
        'Content-Type: application/json',
        'Accept: application/json',
        'Prefer: return=representation'
    ],
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_TIMEOUT => 20
]);

$result = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);
curl_close($ch);

if ($result === false) {
    send_response(false, 'Tidak dapat menghubungi Supabase: ' . $error, null, 502);
}

$data = json_decode($result, true);
if ($status < 200 || $status >= 300) {
    // Pesan Supabase dikembalikan agar kolom/constraint yang bermasalah mudah diketahui.
    $detail = is_array($data) ? ($data['message'] ?? $data['details'] ?? null) : null;
    send_response(false, $detail ? 'Gagal menyimpan restoran: ' . $detail : 'Gagal menyimpan restoran ke database.', null, 502);
}

$created = (is_array($data) && isset($data[0])) ? $data[0] : null;
send_response(true, 'Restoran berhasil ditambahkan.', $created, 201);
?>

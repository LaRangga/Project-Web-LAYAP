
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

// Hanya menerima POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    response(false, 'Gunakan metode POST', null, 405);
}

// Periksa login
$user = require_login();

// Hanya finder yang boleh membuat reservasi
if ($user['role'] !== 'finder') {
    response(false, 'Hanya finder yang dapat membuat reservasi', null, 403);
}

// Ambil data JSON
$input = json_decode(file_get_contents('php://input'), true);

if (!is_array($input)) {
    response(false, 'Format JSON tidak valid', null, 400);
}

// Validasi field wajib
$required = [
    'restaurant_id',
    'seat_count',
    'reservation_date',
    'start_time',
    'duration_minutes'
];

foreach ($required as $field) {
    if (!isset($input[$field]) || $input[$field] === '') {
        response(false, "Field $field wajib diisi", null, 400);
    }
}

// Validasi angka
$numericFields = [
    'restaurant_id',
    'seat_count',
    'duration_minutes'
];

foreach ($numericFields as $field) {
    if (
        !is_scalar($input[$field]) ||
        !ctype_digit((string) $input[$field]) ||
        (int) $input[$field] < 1
    ) {
        response(false, "Field $field tidak valid", null, 400);
    }
}

$restaurant_id = (int) $input['restaurant_id'];
$seat_count = (int) $input['seat_count'];
$duration_minutes = (int) $input['duration_minutes'];

// Validasi tanggal
$date = DateTime::createFromFormat('!Y-m-d', $input['reservation_date']);

if (!$date || $date->format('Y-m-d') !== $input['reservation_date']) {
    response(false, 'Format tanggal harus YYYY-MM-DD', null, 400);
}

// Validasi waktu
if (!is_string($input['start_time']) ||
    !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $input['start_time'])) {
    response(false, 'Format waktu tidak valid', null, 400);
}

// Validasi catatan
$notes = $input['notes'] ?? null;

if ($notes !== null && !is_string($notes)) {
    response(false, 'Format catatan tidak valid', null, 400);
}

if ($notes !== null && mb_strlen($notes) > 1000) {
    response(false, 'Catatan maksimal 1000 karakter', null, 400);
}

// Periksa restoran di Supabase
$restaurantUrl = rtrim(SUPABASE_URL, '/') .
    '/rest/v1/restaurants?id=eq.' . $restaurant_id .
    '&select=id,status,max_seats_per_reservation,max_duration_minutes';

$ch = curl_init($restaurantUrl);

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'apikey: ' . SUPABASE_SECRET_KEY,
        'Authorization: Bearer ' . SUPABASE_SECRET_KEY,
        'Accept: application/json'
    ],
    CURLOPT_TIMEOUT => 15
]);

$restaurantResult = curl_exec($ch);
$restaurantStatus = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if ($restaurantResult === false) {
    curl_close($ch);
    response(false, 'Gagal memeriksa restoran', null, 500);
}

curl_close($ch);

$restaurantData = json_decode($restaurantResult, true);

if ($restaurantStatus < 200 || $restaurantStatus >= 300) {
    response(false, 'Gagal memeriksa data restoran', null, 502);
}

if (empty($restaurantData)) {
    response(false, 'Restoran tidak ditemukan', null, 404);
}

$restaurant = $restaurantData[0];

// Pastikan restoran aktif
if ($restaurant['status'] !== 'active') {
    response(false, 'Restoran sedang tidak tersedia', null, 400);
}

// Periksa batas maksimal kursi
$maxSeats = (int) $restaurant['max_seats_per_reservation'];

if ($seat_count > $maxSeats) {
    response(false, "Jumlah kursi maksimal untuk reservasi ini adalah $maxSeats", null, 400);
}

// Periksa batas durasi
$maxDuration = (int) $restaurant['max_duration_minutes'];

if ($duration_minutes > $maxDuration) {
    response(false, "Durasi reservasi maksimal adalah $maxDuration menit", null, 400);
}

// Siapkan data reservasi
$payload = [
    'finder_id' => $user['id'],
    'restaurant_id' => $restaurant_id,
    'seat_count' => $seat_count,
    'reservation_date' => $input['reservation_date'],
    'start_time' => $input['start_time'],
    'duration_minutes' => $duration_minutes,
    'notes' => $notes
];

// Kirim reservasi ke Supabase
$url = rtrim(SUPABASE_URL, '/') . '/rest/v1/reservations';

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
    response(false, 'Gagal membuat reservasi', $data, $status);
}

response(true, 'Reservasi berhasil dibuat', $data, 201);
?>

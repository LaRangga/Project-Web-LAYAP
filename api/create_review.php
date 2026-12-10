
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

// Hanya finder yang boleh memberikan ulasan
if ($user['role'] !== 'finder') {
    response(false, 'Hanya finder yang dapat memberikan ulasan', null, 403);
}

// Ambil data JSON
$input = json_decode(file_get_contents('php://input'), true);

if (
    !is_array($input) ||
    !isset($input['reservation_id']) ||
    !isset($input['rating'])
) {
    response(false, 'ID reservasi dan rating wajib diisi', null, 400);
}

// Validasi UUID
$reservationId = $input['reservation_id'];

if (
    !is_string($reservationId) ||
    !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $reservationId)
) {
    response(false, 'ID reservasi tidak valid', null, 400);
}

// Validasi rating
$rating = filter_var($input['rating'], FILTER_VALIDATE_INT);

if ($rating === false || $rating < 1 || $rating > 5) {
    response(false, 'Rating harus berupa angka 1 sampai 5', null, 400);
}

// Validasi komentar
$comment = $input['comment'] ?? null;

if ($comment !== null && !is_string($comment)) {
    response(false, 'Format komentar tidak valid', null, 400);
}

if ($comment !== null && mb_strlen($comment) > 2000) {
    response(false, 'Komentar maksimal 2000 karakter', null, 400);
}

$baseUrl = rtrim(SUPABASE_URL, '/') . '/rest/v1';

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

// Cari reservasi milik finder yang sedang login
$reservationUrl = $baseUrl .
    '/reservations?select=id,restaurant_id,status,finder_id,reservation_date,start_time,duration_minutes' .
    '&id=eq.' . rawurlencode($reservationId) .
    '&finder_id=eq.' . rawurlencode($user['id']);

$reservationResponse = supabaseRequest($reservationUrl);

if (!$reservationResponse['success']) {
    response(false, 'Gagal menghubungi Supabase', null, 500);
}

if ($reservationResponse['status'] !== 200) {
    response(false, 'Gagal memeriksa reservasi', null, 502);
}

$reservations = json_decode($reservationResponse['result'], true);

if (!is_array($reservations)) {
    response(false, 'Respons data reservasi tidak valid', null, 502);
}

if (empty($reservations)) {
    response(false, 'Reservasi tidak ditemukan atau bukan milik Anda', null, 404);
}

$reservation = $reservations[0];

// Pastikan reservasi sudah dikonfirmasi
if ($reservation['status'] !== 'confirmed') {
    response(false, 'Ulasan hanya dapat diberikan untuk reservasi yang sudah dikonfirmasi', null, 400);
}

// Pastikan waktu reservasi sudah selesai
try {
    $timezone = new DateTimeZone('Asia/Jakarta');

    $reservationStart = new DateTimeImmutable(
        $reservation['reservation_date'] . ' ' . $reservation['start_time'],
        $timezone
    );

    $reservationEnd = $reservationStart->modify(
        '+' . (int) $reservation['duration_minutes'] . ' minutes'
    );

    $now = new DateTimeImmutable('now', $timezone);

} catch (Exception $e) {
    response(false, 'Data waktu reservasi tidak valid', null, 500);
}

if ($now < $reservationEnd) {
    response(false, 'Ulasan hanya dapat diberikan setelah waktu reservasi selesai', null, 400);
}

// Siapkan data ulasan dari database dan session
$payload = [
    'reservation_id' => $reservation['id'],
    'finder_id' => $user['id'],
    'restaurant_id' => $reservation['restaurant_id'],
    'rating' => $rating,
    'comment' => $comment
];

// Kirim ulasan ke Supabase
$reviewUrl = $baseUrl . '/reviews';

$reviewResponse = supabaseRequest(
    $reviewUrl,
    'POST',
    $payload
);

if (!$reviewResponse['success']) {
    response(false, 'Gagal menghubungi Supabase', null, 500);
}

$reviewData = json_decode($reviewResponse['result'], true);

// Periksa hasil insert
if (
    $reviewResponse['status'] < 200 ||
    $reviewResponse['status'] >= 300
) {
    if ($reviewResponse['status'] === 409) {
        response(false, 'Reservasi ini sudah memiliki ulasan', null, 409);
    }

    response(false, 'Gagal membuat ulasan', $reviewData, 502);
}

response(true, 'Ulasan berhasil dibuat', $reviewData, 201);
?>

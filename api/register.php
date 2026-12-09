
<?php
require_once __DIR__ . '/../config/supabase.php';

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

// Ambil data JSON
$input = json_decode(file_get_contents('php://input'), true);

if (!is_array($input)) {
    response(false, 'Format JSON tidak valid', null, 400);
}

// Ambil data pengguna
$full_name = trim($input['full_name'] ?? '');
$email = strtolower(trim($input['email'] ?? ''));
$password = $input['password'] ?? '';
$phone = trim($input['phone'] ?? '');
$role = $input['role'] ?? 'finder';
if (!is_string($role) || !in_array($role, ['finder', 'owner'], true)) {
    response(false, 'Role tidak valid', null, 400);
}

// Validasi nama
if ($full_name === '') {
    response(false, 'Nama lengkap wajib diisi', null, 400);
}

if (mb_strlen($full_name) > 150) {
    response(false, 'Nama lengkap maksimal 150 karakter', null, 400);
}

// Validasi email
if (
    !is_string($email) ||
    strlen($email) > 254 ||
    !filter_var($email, FILTER_VALIDATE_EMAIL)
) {
    response(false, 'Format email tidak valid', null, 400);
}

// Validasi password
if (!is_string($password) || strlen($password) < 8) {
    response(false, 'Password minimal 8 karakter', null, 400);
}

if (strlen($password) > 72) {
    response(false, 'Password maksimal 72 byte', null, 400);
}

// Validasi nomor telepon
if (!is_string($phone) || strlen($phone) > 30) {
    response(false, 'Nomor telepon tidak valid atau terlalu panjang', null, 400);
}

// Hash password
$password_hash = password_hash($password, PASSWORD_DEFAULT);

if ($password_hash === false) {
    response(false, 'Gagal memproses password', null, 500);
}

// Siapkan data pengguna
$payload = [
    'full_name' => $full_name,
    'email' => $email,
    'password_hash' => $password_hash,
    'phone' => $phone !== '' ? $phone : null,
    'role' => $role
];

// Kirim data ke Supabase
$url = rtrim(SUPABASE_URL, '/') . '/rest/v1/users';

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
    CURLOPT_TIMEOUT => 15
]);

$result = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if ($result === false) {
    curl_close($ch);
    response(false, 'Gagal menghubungi Supabase', null, 500);
}

curl_close($ch);

// Periksa respons Supabase
$data = json_decode($result, true);

if ($status < 200 || $status >= 300) {
    // Email sudah terdaftar
    if (
        $status === 409 ||
        (is_array($data) && ($data['code'] ?? '') === '23505')
    ) {
        response(false, 'Email sudah terdaftar', null, 409);
    }

    response(false, 'Registrasi gagal', null, 502);
}

// Ambil hanya informasi yang aman dikirim ke frontend
$userData = null;

if (is_array($data) && isset($data[0])) {
    $user = $data[0];

    $userData = [
        'id' => $user['id'] ?? null,
        'full_name' => $user['full_name'] ?? null,
        'email' => $user['email'] ?? null,
        'phone' => $user['phone'] ?? null,
        'role' => $user['role'] ?? null,
        'created_at' => $user['created_at'] ?? null
    ];
}

response(true, 'Registrasi berhasil', $userData, 201);
?>

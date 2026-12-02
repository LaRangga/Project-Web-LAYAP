
<?php
require_once __DIR__ . '/../config/supabase.php';

header('Content-Type: application/json');

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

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

// Ambil input
$email = strtolower(trim($input['email'] ?? ''));
$password = $input['password'] ?? '';

// Validasi email
if (
    !is_string($email) ||
    strlen($email) > 254 ||
    !filter_var($email, FILTER_VALIDATE_EMAIL)
) {
    response(false, 'Email atau password tidak valid', null, 400);
}

// Validasi password
if (!is_string($password) || $password === '' || strlen($password) > 72) {
    response(false, 'Email atau password tidak valid', null, 400);
}

// Cari pengguna berdasarkan email
$url = rtrim(SUPABASE_URL, '/') .
    '/rest/v1/users?email=eq.' . rawurlencode($email) .
    '&select=id,email,password_hash,full_name,role,phone';

$ch = curl_init($url);

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'apikey: ' . SUPABASE_SECRET_KEY,
        'Authorization: Bearer ' . SUPABASE_SECRET_KEY,
        'Accept: application/json'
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
if ($status !== 200) {
    response(false, 'Gagal mengambil data pengguna', null, 502);
}

$users = json_decode($result, true);

if (!is_array($users)) {
    response(false, 'Respons data pengguna tidak valid', null, 502);
}

// Periksa akun
if (empty($users)) {
    response(false, 'Email atau password salah', null, 401);
}

$user = $users[0];

// Verifikasi password
if (
    !isset($user['password_hash']) ||
    !password_verify($password, $user['password_hash'])
) {
    response(false, 'Email atau password salah', null, 401);
}

// Pastikan role valid
if (!in_array($user['role'], ['finder', 'owner'], true)) {
    response(false, 'Role pengguna tidak valid', null, 403);
}

// Buat session baru
session_regenerate_id(true);

$_SESSION['user_id'] = $user['id'];
$_SESSION['user_email'] = $user['email'];
$_SESSION['user_role'] = $user['role'];

// Siapkan data aman untuk frontend
$userData = [
    'id' => $user['id'],
    'email' => $user['email'],
    'full_name' => $user['full_name'],
    'phone' => $user['phone'],
    'role' => $user['role']
];

response(true, 'Login berhasil', $userData);
?>

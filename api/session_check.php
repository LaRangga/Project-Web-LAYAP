
<?php
require_once __DIR__ . '/../config/auth.php';

header('Content-Type: application/json');

// Periksa apakah session aktif
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);

    echo json_encode([
        'success' => false,
        'message' => 'Pengguna belum login',
        'data' => null
    ], JSON_PRETTY_PRINT);

    exit;
}

// Ambil data pengguna dari session
echo json_encode([
    'success' => true,
    'message' => 'Session pengguna aktif',
    'data' => [
        'user_id' => $_SESSION['user_id'],
        'email' => $_SESSION['user_email'],
        'role' => $_SESSION['user_role']
    ]
], JSON_PRETTY_PRINT);
?>

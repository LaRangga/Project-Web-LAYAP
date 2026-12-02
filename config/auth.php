
<?php

// Pengaturan keamanan session
if (session_status() === PHP_SESSION_NONE) {

    // Aktifkan strict mode
    ini_set('session.use_strict_mode', '1');

    // Cookie hanya dapat diakses melalui HTTP request
    ini_set('session.cookie_httponly', '1');

    // Cookie hanya dikirim melalui HTTPS jika tersedia
    $isSecure = (
        isset($_SERVER['HTTPS']) &&
        $_SERVER['HTTPS'] !== 'off'
    );

    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $isSecure,
        'httponly' => true,
        'samesite' => 'Lax'
    ]);

    // Mulai session
    session_start();
}

// Fungsi untuk memeriksa login pengguna
function require_login() {

    if (
        !isset($_SESSION['user_id']) ||
        !isset($_SESSION['user_email']) ||
        !isset($_SESSION['user_role'])
    ) {
        http_response_code(401);

        header('Content-Type: application/json');

        echo json_encode([
            'success' => false,
            'message' => 'Silakan login terlebih dahulu',
            'data' => null
        ], JSON_PRETTY_PRINT);

        exit;
    }

    // Mengembalikan identitas pengguna
    return [
        'id' => $_SESSION['user_id'],
        'email' => $_SESSION['user_email'],
        'role' => $_SESSION['user_role']
    ];
}

?>

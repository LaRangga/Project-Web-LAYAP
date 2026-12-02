
<?php
require_once __DIR__ . '/../config/auth.php';

header('Content-Type: application/json');

// Hapus seluruh data session
$_SESSION = [];

// Hapus cookie session
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();

    setcookie(
        session_name(),
        '',
        [
            'expires' => time() - 42000,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => $params['samesite'] ?? 'Lax'
        ]
    );
}

// Hancurkan session
session_destroy();

http_response_code(200);

echo json_encode([
    'success' => true,
    'message' => 'Logout berhasil',
    'data' => null
], JSON_PRETTY_PRINT);
?>

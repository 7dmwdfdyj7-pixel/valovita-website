<?php
/**
 * VALOVITA v2 — submit-preorder.php
 * Hostinger PHP mail handler.
 * JSON ve klasik POST verisi her ikisini de kabul eder.
 */

header('Content-Type: application/json; charset=UTF-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Yöntem desteklenmiyor.']);
    exit;
}

/* ─── Giriş verisini al: JSON veya POST ─── */
$rawInput = file_get_contents('php://input');
$jsonData = json_decode($rawInput, true);

if ($jsonData && is_array($jsonData)) {
    $name    = trim($jsonData['name']    ?? '');
    $email   = trim($jsonData['email']   ?? '');
    $phone   = trim($jsonData['phone']   ?? '');
    $product = trim($jsonData['product'] ?? '');
} else {
    $name    = trim($_POST['name']    ?? '');
    $email   = trim($_POST['email']   ?? '');
    $phone   = trim($_POST['phone']   ?? '');
    $product = trim($_POST['product'] ?? '');
}

/* ─── Doğrulama ─── */
if (mb_strlen($name, 'UTF-8') < 2) {
    echo json_encode(['success' => false, 'message' => 'Lütfen adınızı ve soyadınızı giriniz.']);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['success' => false, 'message' => 'Geçerli bir e-posta adresi giriniz.']);
    exit;
}

if (!preg_match('/^[0-9]{10,}$/', $phone)) {
    echo json_encode(['success' => false, 'message' => 'Geçerli bir telefon numarası giriniz (sadece rakam, en az 10 hane).']);
    exit;
}

/* ─── Güvenlik: başlık enjeksiyonunu önle ─── */
$safeName    = str_replace(["\r","\n"], '', htmlspecialchars($name,    ENT_QUOTES|ENT_HTML5, 'UTF-8'));
$safeEmail   = str_replace(["\r","\n"], '', htmlspecialchars($email,   ENT_QUOTES|ENT_HTML5, 'UTF-8'));
$safePhone   = htmlspecialchars($phone,   ENT_QUOTES|ENT_HTML5, 'UTF-8');
$safeProduct = htmlspecialchars($product, ENT_QUOTES|ENT_HTML5, 'UTF-8');

/* ─── E-posta oluştur ─── */
$to      = 'melekmelek783@gmail.com';
$subject = '=?UTF-8?B?' . base64_encode('Yeni Ön Sipariş Talebi') . '?=';

$body  = "Yeni bir ön sipariş talebi alındı.\n";
$body .= str_repeat('─', 40) . "\n\n";
$body .= "Ürün        : {$safeProduct}\n";
$body .= "Ad Soyad    : {$safeName}\n";
$body .= "E-posta     : {$safeEmail}\n";
$body .= "Telefon     : {$safePhone}\n\n";
$body .= str_repeat('─', 40) . "\n";
$body .= "VALOVITA Ön Sipariş Sistemi\n";

$headers  = "From: VALOVITA <noreply@valovita.com>\r\n";
$headers .= "Reply-To: {$safeEmail}\r\n";
$headers .= "MIME-Version: 1.0\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
$headers .= "Content-Transfer-Encoding: 8bit\r\n";

/* ─── Gönder ─── */
$sent = @mail($to, $subject, $body, $headers);

if ($sent) {
    echo json_encode([
        'success' => true,
        'message' => 'Ön sipariş talebiniz başarıyla alındı! En kısa sürede sizinle iletişime geçeceğiz.'
    ]);
} else {
    error_log('VALOVITA mail() başarısız: ' . $safeEmail);
    echo json_encode([
        'success' => false,
        'message' => 'E-posta gönderilemedi. Lütfen daha sonra tekrar deneyiniz.'
    ]);
}

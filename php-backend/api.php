<?php
/**
 * =============================================================================
 * php-backend/api.php - PHP Backend API Handler
 * =============================================================================
 *
 * Alternative backend for clients who prefer PHP hosting (GoDaddy, cPanel, etc.)
 * Handles form submissions for:
 * - POST /api/subscribe - Newsletter subscription (name, email) → adds to MailerLite
 * - POST /api/contact - Contact form (name, email, message) → sends via Resend
 * - GET /api/health - Health check
 *
 * Features (mirrors js-backend/worker.js):
 * - Server-side validation
 * - Input sanitization (XSS prevention)
 * - Honeypot check
 * - Rate limiting (file-based)
 * - CORS headers
 *
 * Requirements:
 * - PHP 8.0+
 * - cURL extension
 * - Resend API key (for contact form emails)
 * - MailerLite API key (for newsletter subscriptions)
 *
 * =============================================================================
 */

// Load configuration (local overrides default)
$config = include __DIR__ . '/config.php';
$localConfigFile = __DIR__ . '/config.local.php';
if (file_exists($localConfigFile)) {
    $localConfig = include $localConfigFile;
    $config = array_merge($config, $localConfig);
}

// ============================================================================
// Configuration Access Functions
// ============================================================================

function getConfig($key, $default = null) {
    global $config;
    return $config[$key] ?? $default;
}

// ============================================================================
// Request Handling
// ============================================================================

// Set CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS, GET');
header('Access-Control-Allow-Headers: Content-Type, X-API-Key');
header('Content-Type: application/json');

// Handle CORS preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Parse request method and path
$method = $_SERVER['REQUEST_METHOD'];
$requestUri = $_SERVER['REQUEST_URI'];
$path = parse_url($requestUri, PHP_URL_PATH);

// Extract endpoint from path (handles /api.php/subscribe or /subscribe)
$endpoint = basename($path);

// Route to appropriate handler
try {
    if ($method === 'GET' && $endpoint === 'health') {
        jsonResponse(true, 'PHP backend is running', ['version' => '1.0']);
    } elseif ($method === 'POST' && $endpoint === 'subscribe') {
        handleSubscribe();
    } elseif ($method === 'POST' && $endpoint === 'contact') {
        handleContact();
    } else {
        jsonResponse(false, 'Endpoint not found', null, 404);
    }
} catch (Exception $e) {
    error_log('PHP Backend Error: ' . $e->getMessage());
    jsonResponse(false, 'Internal server error', null, 500);
}

// ============================================================================
// Subscribe Handler - Add to MailerLite
// ============================================================================

function handleSubscribe() {
    // Rate limiting
    if (getConfig('RATE_LIMIT_ENABLED', true)) {
        $clientIP = getClientIP();
        if (!checkRateLimit($clientIP)) {
            jsonResponse(false, 'Too many requests. Please try again later.');
        }
    }

    // Parse request body
    $body = parseBody();
    if (!$body) {
        jsonResponse(false, 'Invalid request body');
    }

    $name = $body['name'] ?? '';
    $email = $body['email'] ?? '';

    // Validation - name required for subscribe
    if (!$name || !is_string($name) || mb_strlen(trim($name)) < 2) {
        jsonResponse(false, 'Please enter your name (minimum 2 characters)');
    }

    if (!$email || !validateEmail($email)) {
        jsonResponse(false, 'Please enter a valid email address');
    }

    // Length limits
    if (mb_strlen($name) > 100) {
        jsonResponse(false, 'Name too long (max 100 characters)');
    }
    if (mb_strlen($email) > 254) {
        jsonResponse(false, 'Email too long (max 254 characters)');
    }

    // Sanitize input
    $sanitizedName = sanitize(trim($name));
    $sanitizedEmail = sanitize(trim($email));

    // Honeypot check
    if (!empty($body['website'])) {
        jsonResponse(true, 'Thank you for subscribing!');
    }

    // Send to MailerLite
    $result = addSubscriberToMailerLite($sanitizedEmail, $sanitizedName);

    if ($result['success']) {
        jsonResponse(true, 'Thank you for subscribing!');
    } elseif (!empty($result['alreadyExists'])) {
        jsonResponse(true, 'You are already subscribed!');
    } else {
        $errorMsg = $result['error'] ?? 'Unknown error';
        error_log('MailerLite error: ' . $errorMsg);
        jsonResponse(false, 'Subscription failed: ' . $errorMsg);
    }
}

// ============================================================================
// Contact Handler - Send email via Resend
// ============================================================================

function handleContact() {
    // Rate limiting
    if (getConfig('RATE_LIMIT_ENABLED', true)) {
        $clientIP = getClientIP();
        if (!checkRateLimit($clientIP)) {
            jsonResponse(false, 'Too many requests. Please try again later.');
        }
    }

    // Parse request body
    $body = parseBody();
    if (!$body) {
        jsonResponse(false, 'Invalid request body');
    }

    $name = $body['name'] ?? '';
    $email = $body['email'] ?? '';
    $message = $body['message'] ?? '';

    // Validation
    if (!$name || !is_string($name) || mb_strlen(trim($name)) < 2) {
        jsonResponse(false, 'Please enter a valid name (minimum 2 characters)');
    }

    if (!$email || !validateEmail($email)) {
        jsonResponse(false, 'Please enter a valid email address');
    }

    if (!$message || !is_string($message) || mb_strlen(trim($message)) < 10) {
        jsonResponse(false, 'Please enter a message (minimum 10 characters)');
    }

    // Length limits
    if (mb_strlen($name) > 100) {
        jsonResponse(false, 'Name too long (max 100 characters)');
    }
    if (mb_strlen($email) > 254) {
        jsonResponse(false, 'Email too long (max 254 characters)');
    }
    if (mb_strlen($message) > 5000) {
        jsonResponse(false, 'Message too long (max 5000 characters)');
    }

    // Sanitize input
    $sanitizedName = sanitize(trim($name));
    $sanitizedEmail = sanitize(trim($email));
    $sanitizedMessage = sanitize(trim($message));

    // Honeypot check
    if (!empty($body['website'])) {
        jsonResponse(true, 'Thank you! Your message has been sent.');
    }

    // Send notification email to site owner
    $notificationResult = sendContactNotification($sanitizedName, $sanitizedEmail, $sanitizedMessage);

    // Send confirmation to submitter
    $confirmationResult = sendConfirmation($sanitizedName, $sanitizedEmail);

    jsonResponse(true, 'Thank you! Your message has been sent.');
}

// ============================================================================
// Rate Limiting (File-based)
// ============================================================================

function checkRateLimit($ip) {
    $maxRequests = getConfig('RATE_LIMIT_MAX', 5);
    $windowSeconds = getConfig('RATE_LIMIT_WINDOW', 300);
    $rateLimitDir = __DIR__ . '/rate-limits';

    // Create directory if it doesn't exist
    if (!is_dir($rateLimitDir)) {
        mkdir($rateLimitDir, 0755, true);
    }

    // Create rate limit file path (hashed IP for security)
    $ipHash = md5($ip);
    $filePath = $rateLimitDir . '/' . $ipHash . '.json';
    $now = time();
    $resetAt = $now + $windowSeconds;

    // Read existing rate limit data
    $rateData = ['count' => 0, 'resetAt' => $resetAt];
    if (file_exists($filePath)) {
        $content = file_get_contents($filePath);
        $rateData = json_decode($content, true) ?: $rateData;

        // Check if window has expired
        if ($now > $rateData['resetAt']) {
            $rateData = ['count' => 0, 'resetAt' => $resetAt];
        }
    }

    // Check if limit exceeded
    if ($rateData['count'] >= $maxRequests) {
        return false;
    }

    // Increment and save
    $rateData['count']++;
    $rateData['resetAt'] = $resetAt;
    file_put_contents($filePath, json_encode($rateData));

    return true;
}

// ============================================================================
// MailerLite API Integration
// ============================================================================

function addSubscriberToMailerLite($email, $name) {
    $apiKey = getConfig('MAILERLITE_API_KEY');

    if (!$apiKey) {
        return ['success' => false, 'error' => 'MailerLite API key not configured'];
    }

    // Parse name into first/last
    $nameParts = explode(' ', trim($name), 2);
    $firstName = $nameParts[0];
    $lastName = $nameParts[1] ?? '';

    // cURL request to MailerLite
    $ch = curl_init('https://connect.mailerlite.com/api/subscribers');
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
        'email' => $email,
        'fields' => [
            'name' => $firstName,
            'last_name' => $lastName
        ],
        'resubscribe' => true
    ]));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Authorization: Bearer ' . $apiKey,
        'Content-Type: application/json',
        'Accept: application/json'
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);

    if ($error) {
        return ['success' => false, 'error' => 'cURL error: ' . $error];
    }

    if ($httpCode === 422) {
        return ['success' => false, 'alreadyExists' => true];
    }

    if ($httpCode !== 200 && $httpCode !== 201) {
        $responseData = json_decode($response, true);
        $errorMsg = $responseData['message'] ?? 'Unknown error (HTTP ' . $httpCode . ')';
        return ['success' => false, 'error' => $errorMsg];
    }

    return ['success' => true];
}

// ============================================================================
// Resend API Integration
// ============================================================================

function sendContactNotification($name, $email, $message) {
    $apiKey = getConfig('RESEND_API_KEY');
    $toEmail = getConfig('CONTACT_NOTIFICATION_EMAIL');

    if (!$apiKey || !$toEmail) {
        error_log('Resend not configured - skipping notification');
        return ['success' => true]; // Fail silently
    }

    $htmlBody = '
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ' . htmlspecialchars($name) . '</p>
        <p><strong>Email:</strong> ' . htmlspecialchars($email) . '</p>
        <p><strong>Message:</strong></p>
        <p>' . nl2br(htmlspecialchars($message)) . '</p>
    ';

    return sendResendEmail(
        'Contact Form <onboarding@resend.dev>',
        [$toEmail],
        "New Contact Form Submission from " . $name,
        $htmlBody
    );
}

function sendConfirmation($name, $email) {
    $apiKey = getConfig('RESEND_API_KEY');

    if (!$apiKey) {
        return ['success' => true]; // Skip if no API key
    }

    $htmlBody = '
        <h2>Thank you, ' . htmlspecialchars($name) . '!</h2>
        <p>We\'ve received your message and will get back to you shortly.</p>
        <p>- The Team</p>
    ';

    return sendResendEmail(
        'Contact Form <onboarding@resend.dev>',
        [$email],
        'Thank you for reaching out!',
        $htmlBody
    );
}

function sendResendEmail($from, $to, $subject, $html) {
    $apiKey = getConfig('RESEND_API_KEY');

    $ch = curl_init('https://api.resend.com/emails');
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
        'from' => $from,
        'to' => $to,
        'subject' => $subject,
        'html' => $html
    ]));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Authorization: Bearer ' . $apiKey,
        'Content-Type: application/json'
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);

    if ($error) {
        error_log('Resend cURL error: ' . $error);
        return ['success' => false, 'error' => $error];
    }

    if ($httpCode !== 200 && $httpCode !== 201) {
        $responseData = json_decode($response, true);
        $errorMsg = $responseData['message'] ?? 'Unknown error';
        error_log('Resend API error: ' . $errorMsg);
        return ['success' => false, 'error' => $errorMsg];
    }

    return ['success' => true];
}

// ============================================================================
// Utility Functions
// ============================================================================

function parseBody() {
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';

    // Try to get raw input
    $rawInput = file_get_contents('php://input');

    if (empty($rawInput)) {
        // Fallback to $_POST
        return $_POST ?: null;
    }

    if (strpos($contentType, 'application/json') !== false) {
        $data = json_decode($rawInput, true);
        return $data ?: null;
    }

    if (strpos($contentType, 'application/x-www-form-urlencoded') !== false) {
        parse_str($rawInput, $data);
        return $data ?: null;
    }

    // Try JSON anyway as fallback
    $data = json_decode($rawInput, true);
    return $data ?: null;
}

function validateEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function sanitize($input) {
    if (!is_string($input)) {
        return '';
    }

    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}

function getClientIP() {
    // Check common proxy headers
    $headers = [
        'HTTP_CF_CONNECTING_IP',     // Cloudflare
        'HTTP_X_FORWARDED_FOR',      // Proxy
        'HTTP_X_REAL_IP',            // Nginx proxy
        'REMOTE_ADDR'                // Standard
    ];

    foreach ($headers as $header) {
        if (!empty($_SERVER[$header])) {
            $ip = $_SERVER[$header];
            // X-Forwarded-For can have multiple IPs, take the first
            if (strpos($ip, ',') !== false) {
                $ip = trim(explode(',', $ip)[0]);
            }
            if (filter_var($ip, FILTER_VALIDATE_IP)) {
                return $ip;
            }
        }
    }

    return $_SERVER['REMOTE_ADDR'] ?? 'unknown';
}

function jsonResponse($success, $message, $data = null, $status = 200) {
    http_response_code($status);
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data' => $data
    ]);
    exit;
}
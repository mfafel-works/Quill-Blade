<?php
/**
 * =============================================================================
 * php-backend/config.php - Configuration Template
 * =============================================================================
 *
 * Copy this file to config.local.php and fill in your actual API keys.
 * Keep config.local.php private (it's in .gitignore).
 *
 * =============================================================================
 */

return [
    /**
     * MailerLite API Key
     * Get from: https://www.mailerlite.com/ → Integrations → API
     * Key starts with "eyJ..."
     */
    'MAILERLITE_API_KEY' => '',

    /**
     * Resend API Key
     * Get from: https://resend.com/ → API Keys → Create Key
     * Key starts with "re_..."
     */
    'RESEND_API_KEY' => '',

    /**
     * Email address to receive contact form submissions
     * Example: 'you@example.com'
     */
    'CONTACT_NOTIFICATION_EMAIL' => '',

    /**
     * Rate Limiting Settings
     */
    'RATE_LIMIT_ENABLED' => true,
    'RATE_LIMIT_MAX' => 5,           // Max requests per window
    'RATE_LIMIT_WINDOW' => 300       // Window in seconds (5 minutes)
];
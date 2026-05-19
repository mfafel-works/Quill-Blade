/**
 * =============================================================================
 * workers/config.js - Cloudflare Worker Configuration
 * =============================================================================
 * 
 * Documents required secrets and bindings for the Worker.
 * DO NOT commit actual API keys to version control!
 * 
 * =============================================================================
 * SETUP INSTRUCTIONS FOR CLIENT
 * =============================================================================
 * 
 * Step 1: Create Secrets in Cloudflare Dashboard
 * ------------------------------------------------
 * 1. Go to Cloudflare Dashboard → Workers & Pages → Your Worker
 * 2. Go to Settings → Variables → Add Secret
 * 3. Create each secret listed below
 * 
 * Required Secrets:
 * -----------------
 * MAILERLITE_API_KEY
 *   - Your MailerLite API token
 *   - Get from: MailerLite → Integrations → API
 * 
 * RESEND_API_KEY
 *   - Your Resend API token
 *   - Get from: resend.com → API Keys
 * 
 * CONTACT_NOTIFICATION_EMAIL
 *   - Email address to receive contact form submissions
 *   - Example: "you@example.com"
 * 
 * Optional:
 * -----------------
 * TEST_MODE
 *   - Set to "true" to bypass rate limiting for testing
 * 
 * RATE_LIMIT_KV
 *   - KV namespace for rate limiting (5 requests / 5 min per IP)
 *   - Must create KV namespace in Cloudflare and bind to worker
 * 
 * Step 2: Add Trigger (Custom Domain)
 * ---------------------------------------------
 * 1. Go to Worker → Settings → Domains & Routes
 * 2. Add custom domain (e.g., worker.yourdomain.workers.dev)
 * 
 * =============================================================================
 */

export default {
  defaults: {
    rateLimitMaxRequests: 5,
    rateLimitWindowSeconds: 300,
    mailerLiteApiUrl: 'https://connect.mailerlite.com/api',
    resendApiUrl: 'https://api.resend.com'
  },

  requiredSecrets: [
    'MAILERLITE_API_KEY',
    'RESEND_API_KEY',
    'CONTACT_NOTIFICATION_EMAIL'
  ],

  requiredBindings: []
};
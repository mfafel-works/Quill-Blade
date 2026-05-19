/**
 * =============================================================================
 * workers/worker.js - Cloudflare Worker API Handler
 * =============================================================================
 * 
 * Handles form submissions for:
 * - POST /api/contact - Contact form (name, email, message) → sends via Resend
 * - POST /api/subscribe - Newsletter subscription (name, email) → adds to MailerLite
 * 
 * Security:
 * - Site-wide bot/CAPTCHA protection via Cloudflare (not form-level)
 * - Rate limiting per IP (5 requests / 5 minutes) - requires KV binding
 * - Server-side input validation
 * - CORS open for cross-origin requests
 * - MailerLite API integration
 * - Resend email integration
 * 
 * =============================================================================
 */

export default {
  async fetch(request, env) {
    return await handleRequest(request, env);
  }
};

const API_VERSION = '1.0';

/**
 * Main request handler - routes to appropriate handler based on path and method
 */
async function handleRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400'
      }
    });
  }

  // Route: /api/contact (POST only)
  if (path === '/api/contact' && method === 'POST') {
    return await handleContact(request, env);
  }

  // Route: /api/subscribe (POST only)
  if (path === '/api/subscribe' && method === 'POST') {
    return await handleSubscribe(request, env);
  }

  // Health check endpoint
  if (path === '/api/health' && method === 'GET') {
    return jsonResponse(true, 'Worker is running', { version: API_VERSION });
  }

  // 404 for unknown routes
  return jsonResponse(false, 'Endpoint not found', null, 404);
}

/**
 * Parse request body - handles both JSON and URL-encoded form data
 */
async function parseRequestBody(request) {
  const contentType = request.headers.get('Content-Type') || '';
  const text = await request.text();
  
  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  } else if (contentType.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(text);
    const obj = {};
    for (const [key, value] of params) {
      obj[key] = value;
    }
    return obj;
  }
  
  // Try JSON anyway as fallback
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Handle contact form submission
 * Required fields: name, email, message
 */
async function handleContact(request, env) {
  // No form-level CAPTCHA - relies on site-wide Cloudflare protection
  const hostname = null;
  // Rate limiting: Set TEST_MODE=true in Worker secrets to bypass (for testing only)
  const testMode = env.TEST_MODE === 'true';
  
  // Rate limit check (skip if test mode)
  const clientIP = getClientIP(request);
if (!testMode && !await checkRateLimit(clientIP, env)) {
    return jsonResponse(false, 'Too many requests. Please try again later.');
  }

  // Parse form data (handles both JSON and URL-encoded)
  const body = await parseRequestBody(request);
  if (!body) {
    return jsonResponse(false, 'Invalid request body');
  }

  const { name, email, message } = body;

  // Server-side validation
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return jsonResponse(false, 'Please enter a valid name (minimum 2 characters)');
  }

  if (!email || !isValidEmail(email)) {
    return jsonResponse(false, 'Please enter a valid email address');
  }

  if (!message || typeof message !== 'string' || message.trim().length < 10) {
    return jsonResponse(false, 'Please enter a message (minimum 10 characters)');
  }

  // Length limits
  if (name.length > 100) return jsonResponse(false, 'Name too long (max 100 characters)');
  if (email.length > 254) return jsonResponse(false, 'Email too long (max 254 characters)');
  if (message.length > 5000) return jsonResponse(false, 'Message too long (max 5000 characters)');

  // Sanitize input
  const sanitizedName = sanitizeInput(name);
  const sanitizedEmail = sanitizeInput(email);
  const sanitizedMessage = sanitizeInput(message);

  // Honeypot check
  if (body.website && body.website.length > 0) {
    return jsonResponse(true, 'Thank you! Your message has been sent.');
  }

  // Send notification email via Resend
  await sendContactEmail(sanitizedName, sanitizedEmail, sanitizedMessage, env);

  // Send confirmation to submitter via Resend (optional)
  await sendConfirmationEmail(sanitizedName, sanitizedEmail, env);

  return jsonResponse(true, 'Thank you! Your message has been sent.');
}

/**
 * Handle subscribe form submission
 * Required fields: name, email
 */
async function handleSubscribe(request, env) {
  // Skip hostname validation
  const hostname = null;
  // Rate limiting: Set TEST_MODE=true in Worker secrets to bypass (for testing only)
  const testMode = env.TEST_MODE === 'true';
  
  // Rate limit check (skip if test mode)
  const clientIP = getClientIP(request);
  if (!testMode && !await checkRateLimit(clientIP, env)) {
    return jsonResponse(false, 'Too many requests. Please try again later.');
  }

  // Parse form data (handles both JSON and URL-encoded)
  const body = await parseRequestBody(request);
  if (!body) {
    return jsonResponse(false, 'Invalid request body');
  }

  const { name, email } = body;

  // No Turnstile - relies on site-wide Cloudflare protection

  // Server-side validation - name is required for subscribe
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return jsonResponse(false, 'Please enter your name (minimum 2 characters)');
  }

  if (!email || !isValidEmail(email)) {
    return jsonResponse(false, 'Please enter a valid email address');
  }

  // Length limits
  if (name.length > 100) return jsonResponse(false, 'Name too long (max 100 characters)');
  if (email.length > 254) return jsonResponse(false, 'Email too long (max 254 characters)');

  // Sanitize input
  const sanitizedName = sanitizeInput(name);
  const sanitizedEmail = sanitizeInput(email);

  // Honeypot check
  if (body.website && body.website.length > 0) {
    return jsonResponse(true, 'Thank you for subscribing!');
  }

  // Send to MailerLite (email and name only - simplified)
  const result = await addSubscriberToMailerLite(
    sanitizedEmail,
    sanitizedName,
    null,  // fields - removed to avoid API errors
    null,  // group - removed to avoid API errors
    env
  );

  if (result.success) {
    return jsonResponse(true, 'Thank you for subscribing!');
  } else if (result.alreadyExists) {
    return jsonResponse(true, 'You are already subscribed!');
  } else {
    console.error('MailerLite error:', result.error);
    // TEMP: Return actual error for debugging
    return jsonResponse(false, 'MailerLite error: ' + (result.error || 'Unknown error'));
  }
}

/**
 * Verify Cloudflare Turnstile token (currently unused - site-wide protection used instead)
 * Kept for potential future use if form-level CAPTCHA is needed
 */
async function verifyTurnstile(token, env, hostname = null) {
  const secretKey = env.TURNSTILE_SECRET_KEY;
  const testMode = env.TEST_MODE === 'true';
  
  if (!secretKey) {
    console.error('Turnstile secret key not configured');
    return { success: false };
  }

  if (testMode || token === 'TEST_BYPASS') {
    console.log('Turnstile verification bypassed (test mode)');
    return { success: true };
  }

  const body = {
    secret: secretKey,
    response: token
  };
  
  // Add hostname for better validation
  if (hostname) {
    body.hostname = hostname;
  }

  console.log('Verifying Turnstile with body:', JSON.stringify(body));

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const result = await response.json();
    return { success: result.success || false };
  } catch (error) {
    console.error('Turnstile verification error:', error);
    return { success: false };
  }
}

/**
 * Add subscriber to MailerLite
 * Note: Simplified to just create subscriber without custom fields or group assignments
 * to avoid API errors. Configure custom fields and groups in MailerLite dashboard.
 */
async function addSubscriberToMailerLite(email, name, fields, group, env) {
  const apiKey = env.MAILERLITE_API_KEY;
  
  console.log('[MailerLite] Starting subscription for:', email);
  
  if (!apiKey) {
    console.error('[MailerLite] API key is NOT configured in Worker secrets');
    return { success: false, error: 'MailerLite API key not configured' };
  }
  
  console.log('[MailerLite] API key is configured');

  const nameParts = name.trim().split(' ');
  const firstName = nameParts[0];
  const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';

  try {
    console.log('[MailerLite] Sending request to API...');
    const subscriberResponse = await fetch('https://connect.mailerlite.com/api/subscribers', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        email: email,
        fields: {
          name: firstName,
          last_name: lastName
        },
        resubscribe: true
      })
    });

    console.log('[MailerLite] Response status:', subscriberResponse.status);
    const subscriberData = await subscriberResponse.json();
    console.log('[MailerLite] Response data:', JSON.stringify(subscriberData));

    if (subscriberResponse.status === 422) {
      return { success: false, alreadyExists: true };
    }

    if (subscriberResponse.status !== 200 && subscriberResponse.status !== 201) {
      console.error('[MailerLite] API error with status:', subscriberResponse.status);
      return { success: false, error: subscriberData.message || 'Failed to create subscriber (status: ' + subscriberResponse.status + ')' };
    }

    const subscriberId = subscriberData.data?.id;
    if (subscriberId) {
      console.log('[MailerLite] Subscriber created successfully:', subscriberId);
    }

    return { success: true };
  } catch (error) {
    console.error('MailerLite request error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send contact form notification via Resend
 * Sends email to you when someone fills out the contact form
 */
async function sendContactEmail(name, email, message, env) {
  const resendApiKey = env.RESEND_API_KEY;
  const toEmail = env.CONTACT_NOTIFICATION_EMAIL;
  
  if (!resendApiKey) {
    console.warn('RESEND_API_KEY not configured, skipping email');
    return { success: true };
  }

  if (!toEmail) {
    console.warn('CONTACT_NOTIFICATION_EMAIL not configured, skipping email');
    return { success: true };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'Contact Form <onboarding@resend.dev>',
        to: [toEmail],
        subject: `New Contact Form Submission from ${name}`,
        html: `
          <h2>New Contact Form Submission</h2>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Message:</strong></p>
          <p>${message.replace(/\n/g, '<br>')}</p>
        `
      })
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Resend API error:', error);
      return { success: false, error: error.message };
    }

    const data = await response.json();
    console.log('Resend email sent:', data.id);
    return { success: true };
  } catch (error) {
    console.error('Resend request error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send confirmation email to the person who submitted the contact form
 */
async function sendConfirmationEmail(name, email, env) {
  const resendApiKey = env.RESEND_API_KEY;
  
  if (!resendApiKey) {
    return { success: true };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'Contact Form <onboarding@resend.dev>',
        to: [email],
        subject: 'Thank you for reaching out!',
        html: `
          <h2>Thank you, ${name}!</h2>
          <p>We've received your message and will get back to you shortly.</p>
          <p>- The Team</p>
        `
      })
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Resend confirmation error:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Resend confirmation request error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Rate limiting using KV store
 * Returns true if allowed, false if rate limited
 */
async function checkRateLimit(ip, env) {
  const kv = env.RATE_LIMIT_KV;
  
  if (!kv) {
    console.warn('RATE_LIMIT_KV not configured, skipping rate limit');
    return true;
  }

  const key = `rate_limit:${ip}`;
  const now = Date.now();
  const windowMs = 5 * 60 * 1000; // 5 minutes
  const maxRequests = 5;

  try {
    const existing = await kv.get(key, 'json');
    
    if (!existing) {
      await kv.put(key, JSON.stringify({ count: 1, resetAt: now + windowMs }), { expirationTtl: 300 });
      return true;
    }

    if (now > existing.resetAt) {
      // Window expired, reset
      await kv.put(key, JSON.stringify({ count: 1, resetAt: now + windowMs }), { expirationTtl: 300 });
      return true;
    }

    if (existing.count >= maxRequests) {
      return false;
    }

    // Increment count
    existing.count++;
    await kv.put(key, JSON.stringify(existing), { expirationTtl: 300 });
    return true;
  } catch (error) {
    console.error('Rate limit error:', error);
    return true; // Fail open
  }
}

/**
 * Get client IP from request
 */
function getClientIP(request) {
  return request.headers.get('CF-Connecting-IP') || 
         request.headers.get('X-Forwarded-For')?.split(',')[0] || 
         'unknown';
}

/**
 * Validate email format
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Sanitize input - prevent XSS
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') return '';
  return input
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/**
 * Create JSON response
 */
function jsonResponse(success, message, data = null, status = 200) {
  return new Response(JSON.stringify({ success, message, data }), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-API-Key'
    }
  });
}
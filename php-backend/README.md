# PHP Backend - Alternative to Cloudflare Worker

Use this backend if you want to host on GoDaddy, cPanel, or any PHP-enabled server instead of Cloudflare Workers.

---

## What It Does

| Endpoint | Function |
|----------|----------|
| `POST /api/subscribe` | Adds subscriber to MailerLite |
| `POST /api/contact` | Sends contact email via Resend |
| `GET /api/health` | Returns health status |

**Features:**
- ✅ Server-side validation (same as Cloudflare Worker)
- ✅ Input sanitization (XSS prevention)
- ✅ Honeypot spam protection
- ✅ Rate limiting (5 requests per 5 minutes per IP)
- ✅ CORS enabled for cross-origin requests

---

## Requirements

- PHP 8.0 or higher
- cURL extension (standard on most hosts)
- Resend API key (for contact form emails)
- MailerLite API key (for newsletter subscriptions)

---

## Setup Steps

### Step 1: Get Your API Keys

**MailerLite** (for subscribe form):
1. Go to https://www.mailerlite.com
2. Log in → **Integrations** → **API**
3. Copy your API key (starts with `eyJ...`)

**Resend** (for contact form):
1. Go to https://resend.com
2. Log in → **API Keys** → **Create Key**
3. Copy the API key (starts with `re_...`)

### Step 2: Configure API Keys

Create a new file called `config.local.php` in this folder:

```php
<?php
// php-backend/config.local.php

return [
    'MAILERLITE_API_KEY' => 'eyJhbGciOiJIUz...',
    'RESEND_API_KEY' => 're_123abc...',
    'CONTACT_NOTIFICATION_EMAIL' => 'you@example.com'
];
```

This file is automatically ignored by git (see `.gitignore`).

### Step 3: Set Folder Permissions

Create the rate-limits folder and set permissions:

```bash
mkdir -p php-backend/rate-limits
chmod 755 php-backend/rate-limits
```

If you get permission errors, try `chmod 775` or check with your hosting provider.

### Step 4: Upload to Server

Upload the entire `php-backend/` folder to your server.

**Important:** Place this folder **outside your public web directory** if possible to keep it secure.

Example directory structure:
```
/home/username/
├── php-backend/          ← Place outside public_html
│   ├── api.php
│   ├── config.php
│   ├── config.local.php  ← Your API keys (keep private!)
│   ├── .gitignore
│   └── rate-limits/
└── public_html/
    └── (your website files)
```

If you must put it in public_html, add `.php` extension to make it non-discoverable:
```
public_html/api/
```

### Step 5: Update Frontend

Edit `public/assets/js/form-handler.js` and update the API endpoints:

```javascript
// OLD (Cloudflare Worker):
const API_ENDPOINTS = {
    contact: 'https://qbworker.yourname.workers.dev/api/contact',
    subscribe: 'https://qbworker.yourname.workers.dev/api/subscribe',
    newsletter: 'https://qbworker.yourname.workers.dev/api/subscribe'
};

// NEW (PHP Backend):
const API_ENDPOINTS = {
    contact: 'https://yourdomain.com/php-backend/api.php/contact',
    subscribe: 'https://yourdomain.com/php-backend/api.php/subscribe',
    newsletter: 'https://yourdomain.com/php-backend/api.php/subscribe'
};
```

Replace `yourdomain.com` with your actual domain.

### Step 6: Test It Works

Visit the health endpoint:
```
https://yourdomain.com/php-backend/api.php/health
```

Should return:
```json
{"success":true,"message":"PHP backend is running","data":{"version":"1.0"}}
```

---

## Troubleshooting

### "Invalid request body" error
- Check that your frontend is sending data with correct Content-Type header
- The PHP backend accepts both `application/json` and `application/x-www-form-urlencoded`

### "Too many requests" error
- Rate limiting is active (5 requests per 5 minutes)
- Wait 5 minutes or disable it in `config.local.php`:
  ```php
  'RATE_LIMIT_ENABLED' => false
  ```

### "MailerLite API key not configured"
- Make sure `config.local.php` exists and has your API key
- Check for typos in the key

### "Resend API error"
- Verify your Resend API key is correct
- Check Resend dashboard for API key usage

### Permission denied on rate-limits folder
- Change folder permissions: `chmod 755 rate-limits`
- Contact your host if it doesn't work

---

## Security Notes

1. **Keep config.local.php private** - It contains your API keys
2. **Folder outside public_html** - Prevents direct web access
3. **Rate limiting** - Prevents spam/abuse
4. **Input sanitization** - Prevents XSS attacks
5. **Honeypot** - Catches basic bot spam

---

## Files in This Folder

| File | Description |
|------|-------------|
| `api.php` | Main endpoint handler (do not edit) |
| `config.php` | Default configuration template |
| `config.local.php` | Your API keys (create this, in .gitignore) |
| `.gitignore` | Files to ignore in version control |
| `rate-limits/` | Rate limit storage (auto-created) |
| `README.md` | This file |

---

## Need Help?

1. Test health endpoint: `https://yourdomain.com/php-backend/api.php/health`
2. Check PHP error logs on your server
3. Verify all files uploaded correctly
4. Ensure API keys are correct in `config.local.php`

For more details on the Cloudflare Worker version, see `../js-backend/worker.js`
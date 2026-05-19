# By Quill & Blade — Schema-Driven CMS Platform

### Welcome! Project Setup Guide:

This guide walks you through setting up your website with working contact and subscribe forms.

**What you're setting up:**
- A website hosted on Cloudflare Pages
- A contact form that sends you email notifications
- A subscribe form that adds people to your MailerLite newsletter list

---

## Project File Map

Here's a complete map of all the files and folders in this project:

```
Quill-Blade/              	← Main project folder
├── README.md                   ← You are here! Setup instructions
├── js-backend/			  		← Cloudflare Worker (default backend)
│   ├── worker.js                	← Worker that handles form submissions
│   └── doNOTdeployME.md         	← Setup instructions (DO NOT DEPLOY)
├── php-backend/          		← PHP Backend (alternative - see php-backend/README.md)
│   ├── api.php                  	← Main PHP endpoint handler
│   ├── config.php               	← API key template
│   ├── .gitignore               	← Ignores config.local.php
│   └── rate-limits/             	← Rate limit storage (auto-created)
└── public/               		← Website files (upload this to Cloudflare Pages)
   ├── _headers                 	← Cloudflare Pages custom headers
   ├── index.html              		← Main webpage
   ├── assets/            			← All website assets
   │   ├── js/           			← JavaScript files
   │   ├── css/          			← Stylesheets
   │   ├── images/        			← All images
   │   └── data/         			← Data files (config.json)
   └── cms/              		← Content Management System
		├── cms-editor.html       	← CMS webpage
        └── assets/        			← CMS assets
            ├── js/        			← Modular JS system
            │   ├── index.js   			← Main entry point
            │   ├── auth.js    			← Authentication
            │   ├── config.js 			← Configuration
            │   ├── editor.js  			← CMSEditor class
            │   ├── ui.js      			← UI utilities
            │   └── preview.js 			← Preview modal
            └── css/         		← CMS styles
```

---

## Key Files Explained

### Files You Need to Deploy

| What to Upload | Where It Is | Why |
|---------------|-----------|-----|
| **Website** | `Quill-Blade/public/` folder | Your entire website |
| **Backend** | `Quill-Blade/js-backend/worker.js` OR `Quill-Blade/php-backend/` | Handles form submissions |

> **Choose your backend:** Use the **Cloudflare Worker** (js-backend/) for easiest setup, or **PHP** (php-backend/) if you prefer GoDaddy/cPanel hosting. See "Backend Options" below.

### Important Code Files

#### `public/assets/js/form-handler.js`
```
- Location: Quill-Blade/public/assets/js/form-handler.js
- What it does: Sends form data to the Worker
- Key part: API_ENDPOINTS and FormHandler.submit()
  - subscribe: https://[your-worker].workers.dev/api/subscribe
  - contact: https://[your-worker].workers.dev/api/contact
```

#### `public/assets/js/elements.js` (lines 270-340)
```
- Location: Quill-Blade/public/assets/js/elements.js  
- What it does: Creates the HTML for forms
- Contains: renderSubscribeForm(), renderNewsletterForm(), renderContactForm()
```

#### `js-backend/worker.js`
```
- Location: Quill-Blade/js-backend/worker.js
- What it does: Receives form submissions (Cloudflare Worker)
- Handles: /api/subscribe → MailerLite
- Handles: /api/contact → Resend (email)
```

---

## Backend Options

You have **two backend options** for handling form submissions:

### Option A: Cloudflare Worker (Recommended)
- **Location:** `Quill-Blade/js-backend/worker.js`
- **Best for:** Cloudflare Pages hosting (easiest setup)
- **Instructions:** See Step 2 in Setup Checklist below
- **Features:** Rate limiting, validation, MailerLite + Resend integration

### Option B: PHP Backend
- **Location:** `Quill-Blade/php-backend/`
- **Best for:** GoDaddy, cPanel, or any PHP-enabled hosting
- **Instructions:** See `php-backend/README.md`
- **Features:** Same as Cloudflare Worker (rate limiting, validation, MailerLite + Resend)

---

## How the Forms Work

### Subscribe Form Flow
1. Someone enters name + email on your website
2. `form-handler.js` sends to your backend at `/api/subscribe`
3. Backend calls MailerLite API → adds to your mailing list
4. Website shows "Thank you for subscribing!"

### Contact Form Flow
1. Someone fills out contact form (name, email, message)
2. `form-handler.js` sends to your backend at `/api/contact`
3. Backend sends email to you via Resend
4. Backend sends confirmation to the person who filled it out
5. Website shows "Thank you! Your message has been sent."

### Security
- Bot protection is handled by Cloudflare (enable in dashboard)
- No form-level CAPTCHA needed

---

## Setup Checklist

### Step 1: Get Your API Keys

#### MailerLite (for subscribe/newsletter forms)
1. Go to [MailerLite.com](https://www.mailerlite.com)
2. Log in → Go to **Integrations** → **API**
3. Copy your API key (starts with `ey...`)

#### Resend (for contact form)
1. Go to [Resend.com](https://resend.com)
2. Log in → **API Keys** → **Create Key**
3. Copy the API key

---

### Step 2: Deploy the Worker

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Go to **Workers & Pages**
3. Click **Create application** → **Worker**
4. Name it: `qbworker` (or your choice)
5. Click **Edit code**
6. Open `Quill-Blade/workers/worker.js` on your computer
7. Select all the code, copy it
8. Paste it into the Cloudflare editor
9. Click **Save and Deploy**

---

### Step 3: Add Worker Secrets

In your Worker settings:

1. In the Worker, go to **Settings** → **Variables**
2. Click **Add variable**
3. Add these three:

| Variable | Value | Type |
|----------|-------|------|
| `MAILERLITE_API_KEY` | Your MailerLite API key | Plaintext |
| `RESEND_API_KEY` | Your Resend API key | Plaintext |
| `CONTACT_NOTIFICATION_EMAIL` | Your email (you@example.com) | Plaintext |

4. Click **Save** (or Save and Deploy)

---

### Step 4: Deploy the Website

**Option A: Drag and Drop**
1. Go to **Workers & Pages** → Your Pages site
2. Go to **Deployments**
3. Drag the `Quill-Blade/public/` folder onto the page
4. Click **Deploy now**

**Option B: Connect GitHub**
1. Connect your GitHub repository to Cloudflare Pages
2. Set build command: (leave empty for static site)
3. Set output directory: `public`
4. Deploy on push

---

### Step 5: Test It Works

1. Visit your website
2. Fill out the subscribe form → Check your MailerLite dashboard for new subscriber
3. Fill out the contact form → Check your email for the message

---

## Where Everything Is Connected

### Option A: Cloudflare Worker (js-backend/)

```
┌─────────────────────────────────────────────────────────────────┐
│                     YOUR WEBSITE                                 │
│  (quill-blade.pages.dev)                                        │
│                                                                 │
│  ┌─────────────────┐      ┌─────────────────┐                  │
│  │ Subscribe Form   │      │ Contact Form    │                  │
│  │ (name, email)   │      │ (name, email,  │                  │
│  └────────┬────────┘      │  message)    │                  │
│           │              └──────┬────────┘                  │
│           │                    │                             │
│           ▼                    ▼                             │
│  ┌─────────────────────────────────────────┐               │
│  │ form-handler.js (sends to Worker)       │               │
│  │ Location: public/assets/js/form-handler.js │           │
│  └────────────────┬────────────────────┘               │
└───────────────────┼─────────────────────────────────────────────┘
                    │
                    ▼ (POST request)
┌───────────────────────────────────────────────────────────────┐
│                     CLOUDLARE WORKER                          │
│  (qbworker.yourname.workers.dev)                             │
│                                                                 │
│  ┌─────────────────────────────────────────┐                  │
│  │ worker.js                               │                  │
│  │ Location: js-backend/worker.js          │                  │
│  │                                        │                  │
│  │ If /api/subscribe ──► MailerLite        │                  │
│  │ If /api/contact ──► Resend            │                  │
│  └────────────────┬────────────────────┘                  │
│                   │                                          │
│         ┌────────┴────────┐                                 │
│         ▼                 ▼                                 │
│  ┌──────────────┐  ┌──────────────┐                        │
│  │ MailerLite    │  │ Resend       │                        │
│  │ (newsletter) │  │ (email you)  │                        │
│  └──────────────┘  └──────────────┘                        │
└───────────────────────────────────────────────────────────────┘
```

### Option B: PHP Backend (php-backend/)

```
┌─────────────────────────────────────────────────────────────────┐
│                     YOUR WEBSITE                                 │
│  (yourdomain.com)                                              │
│                                                                 │
│  ┌─────────────────┐      ┌─────────────────┐                  │
│  │ Subscribe Form   │      │ Contact Form    │                  │
│  │ (name, email)   │      │ (name, email,  │                  │
│  └────────┬────────┘      │  message)    │                  │
│           │              └──────┬────────┘                  │
│           │                    │                             │
│           ▼                    ▼                             │
│  ┌─────────────────────────────────────────┐               │
│  │ form-handler.js (sends to PHP)          │               │
│  │ Location: public/assets/js/form-handler.js │           │
│  └────────────────┬────────────────────┘               │
└───────────────────┼─────────────────────────────────────────────┘
                    │
                    ▼ (POST request)
┌───────────────────────────────────────────────────────────────┐
│                     PHP BACKEND                                │
│  (yourdomain.com/php-backend/api.php)                       │
│                                                                 │
│  ┌─────────────────────────────────────────┐                  │
│  │ api.php                                 │                  │
│  │ Location: php-backend/api.php           │                  │
│  │                                        │                  │
│  │ If /subscribe ──► MailerLite           │                  │
│  │ If /contact ──► Resend                │                  │
│  └────────────────┬────────────────────┘                  │
│                   │                                          │
│         ┌────────┴────────┐                                 │
│         ▼                 ▼                                 │
│  ┌──────────────┐  ┌──────────────┐                        │
│  │ MailerLite    │  │ Resend       │                        │
│  │ (newsletter) │  │ (email you)  │                        │
│  └──────────────┘  └──────────────┘                        │
└───────────────────────────────────────────────────────────────┘
```
---

## Configuration Reference

### Backend Options

#### Option A: Cloudflare Worker (js-backend/)

**Worker Secrets (Set in Cloudflare Dashboard):**

| Variable | Value | Type |
|----------|-------|------|
| `MAILERLITE_API_KEY` | Your MailerLite API key | Plaintext |
| `RESEND_API_KEY` | Your Resend API key | Plaintext |
| `CONTACT_NOTIFICATION_EMAIL` | Your email | Plaintext |
| `TEST_MODE` | `false` (optional) | Plaintext |

**API Endpoints (in form-handler.js):**

```javascript
// Cloudflare Worker endpoints
const API_ENDPOINTS = {
  contact: 'https://qbworker.yourname.workers.dev/api/contact',
  subscribe: 'https://qbworker.yourname.workers.dev/api/subscribe',
  newsletter: 'https://qbworker.yourname.workers.dev/api/subscribe'
};
```

---

#### Option B: PHP Backend (php-backend/)

**Configuration (in config.local.php):**

```php
<?php
// php-backend/config.local.php
return [
    'MAILERLITE_API_KEY' => 'eyJ...',           // From MailerLite
    'RESEND_API_KEY' => 're_123...',           // From Resend
    'CONTACT_NOTIFICATION_EMAIL' => 'you@example.com'
];
```

**API Endpoints (in form-handler.js):**

```javascript
// PHP backend endpoints
const API_ENDPOINTS = {
  contact: 'https://yourdomain.com/php-backend/api.php/contact',
  subscribe: 'https://yourdomain.com/php-backend/api.php/subscribe',
  newsletter: 'https://yourdomain.com/php-backend/api.php/subscribe'
};
```

**Note:** Replace `yourdomain.com` with your actual domain.

---

## Troubleshooting

### "Form submission failed"
- Check Worker is deployed: `https://[your-worker].workers.dev/api/health`
- Should return: `{"success":true,"message":"Worker is running"...}`

### Subscribe form not adding to MailerLite
- Verify `MAILERLITE_API_KEY` is correct
- Check for typos in the key

### Not receiving contact emails
- Verify `RESEND_API_KEY` is correct
- Verify `CONTACT_NOTIFICATION_EMAIL` is your correct email
- Check Resend dashboard for API key usage

### Check Worker Logs
1. Go to Worker → **Logs** → **Real-time**
2. Submit a form
3. Watch logs appear in real-time

### Forms show error or don't submit
- **Check Turnstile site key** in `public/assets/js/forms.js`
- Lines 108, 145, 176 contain: `data-sitekey="0x4AAAAAADIK_lPTl7aJ1ylS"`
- Get your site key from: Cloudflare Dashboard → Turnstile → Add site
- Replace with your actual site key (starts with 0x4...)

---

## Optional: Enable Bot Protection

1. Add your actual domain to Cloudflare (not .pages.dev)
2. Go to **Security** → **Settings**
3. Enable **Bot Fight Mode**

This is optional - forms work without it.

---

## Summary

### Cloudflare Worker (js-backend/)

| What | Where It's Configured | Required |
|------|---------------------|-----------|
| Subscribe → MailerLite | Worker secret: `MAILERLITE_API_KEY` | Yes |
| Contact → Your Email | Worker secrets: `RESEND_API_KEY` + `CONTACT_NOTIFICATION_EMAIL` | Yes |
| Bot Protection | Cloudflare Dashboard → Security | Optional |
| Forms Work | Both Worker + Pages deployed | Yes |

### PHP Backend (php-backend/)

| What | Where It's Configured | Required |
|------|---------------------|-----------|
| Subscribe → MailerLite | config.local.php: `MAILERLITE_API_KEY` | Yes |
| Contact → Your Email | config.local.php: `RESEND_API_KEY` + `CONTACT_NOTIFICATION_EMAIL` | Yes |
| Forms Work | PHP backend deployed + Pages deployed | Yes |

---

## Need Help?

### Cloudflare Worker
1. Check Worker logs (Dashboard → Worker → Logs)
2. Verify all secrets are set (Worker → Settings → Variables)
3. Test health: `https://[your-worker].workers.dev/api/health`

### PHP Backend
1. Test health: `https://yourdomain.com/php-backend/api.php/health`
2. Verify config.local.php has correct API keys
3. Check PHP error logs on your server

You're all set!

---

## TO-DO Before Production

### Security
- [ ] Enable security headers when going live with HTTPS:
  - Uncomment HSTS in `public/index.html` (line 13)
  - Uncomment Referrer-Policy in `public/index.html` (line 14)
- [x] Re-enable rate limiting in Worker - Done (checks env.TEST_MODE)
- [x] Remove debug console logs - Done in JS files
- [ ] Change default CMS password in `public/assets/data/config.json`
  - Current credentials: username `admin`, password `CHANGE_ME` (SHA-256 hash in config.json)
  - Update `security.cms.username` and `security.cms.password`
  - Generate new SHA-256 hash for a stronger password
- [ ] Update Turnstile site key in `public/assets/js/forms.js`
  - **REQUIRED** for bot protection to work
  - Get your site key from: Cloudflare Dashboard → Turnstile → Add site
  - Update all 3 occurrences (lines 108, 145, 176):
    - Replace: `data-sitekey="0x4AAAAAADIK_lPTl7aJ1ylS"` with your new key
- [ ] Update Turnstile site key in `public/cms/cms-editor.html` (for CMS login protection)
  - Same site key as forms - update line 1424:
    - Replace: `data-sitekey="0x4AAAAAADIK_lPTl7aJ1ylS"` with your new key

### Backend Setup
- [ ] Update Worker URL in frontend files (REQUIRED for forms to work):
  - `public/assets/js/form-handler.js` (lines 34-40):
    - Replace `your-worker.your-account.workers.dev` with your actual worker URL
  - `public/index.html` CSP (line 10):
    - Replace `your-worker.your-account.workers.dev` with your worker URL
  - `public/cms/cms-editor.html` CSP (line 10):
    - Replace `your-worker.your-account.workers.dev` with your worker URL
- [ ] For Cloudflare Worker: Verify secrets set in Cloudflare Dashboard
  - MAILERLITE_API_KEY
  - RESEND_API_KEY
  - CONTACT_NOTIFICATION_EMAIL
- [ ] For PHP Backend: Create `php-backend/config.local.php` with API keys

### Optional Enhancements
- [ ] Add custom domain to Cloudflare for Bot Fight Mode# Quill-Blade

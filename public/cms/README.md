# CMS Editor - By Quill & Blade

Browser-based content management system for the Quill & Blade website.

## Overview

The CMS Editor is a Single Page Application that runs entirely in the browser. It allows non-technical users to:
- Edit page content and elements
- Reorder elements on each page
- Manage navigation items
- Configure site settings
- Manage images and JSON data

## File Structure

```
cms/
├── cms-editor.html     # Main editor interface
└── assets/
    ├── js/             # Modular JavaScript system
    │   ├── index.js    # Main entry point
    │   ├── auth.js     # Authentication
    │   ├── config.js   # Configuration
    │   ├── editor.js  # CMSEditor class
    │   ├── elements.js # Element definitions
    │   ├── canvas-detector.js # Canvas detection utility
    │   ├── ui.js      # UI utilities
    │   └── preview.js # Preview modal
    └── css/            # Editor stylesheets
        ├── cms.css    # Main stylesheet (imports all)
        ├── _variables.css  # Design tokens
        ├── _base.css       # Reset and typography
        ├── _toolbar.css    # Top toolbar
        ├── _tabs.css       # Main tab navigation
        ├── _panels.css     # Editor panels layout
        ├── _elements.css   # Element library (left panel)
        ├── _pagetabs.css   # Page tabs
        ├── _canvas.css     # Main canvas area
        ├── _cards.css      # Section cards
        ├── _forms.css      # Form inputs
        ├── _properties.css # Properties panel (right)
        ├── _images.css     # Image management
        ├── _modal.css      # Modal dialogs and login
        └── _responsive.css # Responsive styles
```

## Accessing the Editor

1. Open `cms/cms-editor.html` directly in your browser
2. Log in with credentials stored in `public/assets/data/config.json`:
   ```json
   "security": {
     "cms": {
       "username": "admin",
       "password": "442cbf3fdf0f24777036e660c32d6e4b5f7621231bff2754673c5a188a2f614a"
     }
   }
   ```

> **⚠️ Security Note:** The default password is "CHANGE_ME" (SHA-256 hash shown above). 
> **You should change this before going live!** Generate a new SHA-256 hash for a strong password 
> and update `security.cms.password` in `config.json`.

## Main Tabs

The editor has seven main tabs:

1. **Pages** - Edit content on each page
   - Select a page from the left panel
   - Drag elements from the element library
   - Reorder elements by dragging
   - Click elements to edit properties in the right panel

2. **Welcome** - Editor introduction and instructions

3. **Navigation** - Manage main navigation menu
   - Add, edit, or remove nav items
   - Reorder items via drag and drop

4. **Footer** - Configure footer content
   - Social media links (Spotify, LinkedIn, Instagram, Discord, YouTube)
   - Copyright text and links

5. **Settings** - Site-wide configuration
   - Site title and logo
   - Default background
   - Navigation items

6. **Images** - Manage image library
   - View all images in assets/images/
   - Copy image paths for use in elements
   - Edit images.json for image metadata

7. **JSON** - Raw data editing
   - Edit config.json directly
   - Edit images.json directly

## Available Elements

The element library (left panel in Pages tab) includes:

| Element | Description |
|---------|-------------|
| Centered Banner | Hero section with heading, subheading, CTA |
| Centered Text | Paragraph content with signature |
| Centered Photo | Image display (e.g., author headshot) |
| Split Visual Left | Image on left, text on right |
| Split Visual Right | Text on left, image on right |
| Card Grid | Grid of content cards |
| Timeline | Historical timeline with events |
| Progress Tracker | Book writing progress display |
| Subscribe Banner | Newsletter signup form |
| Contact Form | Contact form with CAPTCHA |
| Newsletter Form | Standalone newsletter signup |
| Spacer | Vertical spacing element |
| Divider | Horizontal line divider |
| Photo Gallery | Grid of images |
| MailerLite Embed | Paste MailerLite's native embed code |

## Editing Elements

1. Select a page from the page tabs
2. Click an element on the canvas to select it
3. The properties panel (right) shows editable fields
4. Changes save automatically to config.json

### Common Properties

- **Text content** - Editable text fields
- **Links** - Button links (e.g., `#about`, `#contact`)
- **Colors** - Heading, text, button colors
- **Images** - Image file paths from assets/images/

## Data Storage

All content is stored in `assets/data/config.json`:

- **pages** - Each page's elements and settings
- **site** - Site title, logo, defaults
- **nav** - Navigation items
- **footer** - Footer configuration
- **security** - CMS credentials

## Security

- CMS is password-protected (login required)
- Password is stored as **SHA256 hash** in `config.json` (not plain text)
- **Login throttling:** 5 failed attempts = 5 minute lockout
- **Session timeout:** Auto-logout after 90 minutes of inactivity
- API key stored in `config.json` - **change the default key!**
- MailerLite embed warning displayed in CMS (only paste trusted code)

**To change the CMS password:**
1. Generate a SHA256 hash of your new password
2. Update `config.json`: `"password": "your-new-hash"`

**To generate a SHA256 hash:**
- Online: Search "SHA256 Hash Generator"
- Command line: `echo -n "yourpassword" | sha256sum`

## Form Backend Options

Your site has **two backend options** for handling form submissions:

### Option A: Cloudflare Worker (Default)
- Works automatically with default setup
- No configuration needed in config.json
- Handles both subscribe (MailerLite) and contact (Resend) forms
- See main README for setup: `../js-backend/`

### Option B: PHP Backend (Alternative)
- Use if you prefer GoDaddy/cPanel hosting instead of Cloudflare
- Requires uploading `php-backend/` folder to your server
- Update frontend endpoint in `public/assets/js/form-handler.js`
- See setup guide: `../php-backend/README.md`

### MailerLite Embed (Optional)
- Alternative to custom forms - uses MailerLite's native forms
- Available in element library as "MailerLite Embed"
- No backend code needed - paste embed code from MailerLite

## Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Requires JavaScript enabled

## Tips

- Always back up config.json before making large changes
- Use the JSON tab for bulk edits or search/replace
- Image paths are relative to the project root (e.g., `assets/images/bg1.gif`)
- Use `#pageName` format for internal links (e.g., `#about`, `#contact`)

---

For issues, check the main project README.md or review browser console for errors.
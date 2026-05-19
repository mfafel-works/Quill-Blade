/**
 * =============================================================================
 * PREVIEW.JS - CMS Preview Modal Module
 * =============================================================================
 * 
 * This module handles the preview functionality for the CMS editor.
 * It displays the current page in a full-screen modal overlay instead
 * of opening a new window.
 * 
 * Dependencies:
 *   - auth.js (CMS object with config)
 *   - Elements.renderElement() (from elements.js)
 * 
 * Public API:
 *   - openPreview() - Open the preview modal with current page content
 *   - closePreview() - Close the preview modal
 * 
 * =============================================================================
 */

// Import CMS from auth.js
import { CMS } from './auth.js';

/**
 * Sanitize HTML for preview display
 * 
 * Removes script tags and event handlers from HTML to prevent XSS.
 * 
 * @param {string} html - HTML string to sanitize
 * @returns {string} Sanitized HTML
 */
function sanitizeForPreview(html) {
  let sanitized = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  sanitized = sanitized.replace(/\s+on\w+="[^"]*"/gi, '');
  sanitized = sanitized.replace(/\s+on\w+='[^']*'/gi, '');
  return sanitized;
}

/**
 * Generate the preview content HTML
 * 
 * Builds the HTML for the current page including site elements,
 * background styling, and layout.
 * 
 * @returns {string} HTML string for preview content
 */
function generatePreviewContent() {
  let pageHtml = '';
  let bodyStyle = '';
  let navLogoText = '';
  let navLogoImage = '../assets/images/fav-1-favicon.png';
  let footerIconsHtml = '';
  let footerCopyrightText = '';
  let footerCopyrightLinkText = '';
  let footerCopyrightLinkUrl = '';
  
  const editor = window.editor;
  
  // Safety check: ensure editor exists
  if (!editor || !editor.config) {
    return '<p style="padding:40px;text-align:center;color:#666;">Editor not initialized</p>';
  }
  
  // Get site configuration from config.json
  const siteConfig = editor.config.site || {};
  const footerConfig = editor.config.footer || {};
  const navConfig = editor.config.nav || {};
  
  // Author: check footer.name first, then site.logoText or site.author
  const author = footerConfig.name || siteConfig.logoText || siteConfig.author || '';
  // Site name for fallback: check site.brandName, then site.name
  const siteName = siteConfig.brandName || siteConfig.name || '';
  
  // Build navigation HTML
  const logoText = siteConfig.logoText || siteConfig.author || '';
  const logoImage = siteConfig.logoImage ? '../' + siteConfig.logoImage : '../assets/images/fav-1-favicon.png';
  
  let navLinks = '';
  if (navConfig.items && navConfig.items.length > 0) {
    navLinks = navConfig.items.map(item => {
      const isButton = item.class?.includes('button');
      const href = item.href.includes('.html') ? '#' + item.href.replace('.html', '') : '#' + item.href;
      if (isButton) {
        return `<li><a href="${href}" class="button ${item.class || ''}">${item.label}</a></li>`;
      }
      return `<li><a href="${href}" class="${item.class || ''}">${item.label}</a></li>`;
    }).join('');
}
   
  const navHtml = `
<nav class="navbar">
  <div class="logo-container">
    <a href="#index" class="logo">
      ${logoImage ? `<img src="${logoImage}" alt="${siteConfig.title || 'Site'}" class="nav-logo">` : ''}
      <span class="logo-text">${logoText}</span>
    </a>
  </div>
  <div class="hamburger menu-toggle" id="menu-toggle">
    <span></span>
    <span></span>
    <span></span>
  </div>
  <ul class="nav-links" id="nav-links">
    ${navLinks}
  </ul>
</nav>
<div class="mobile-nav-overlay" id="mobile-nav-overlay"></div>
`;
  
  // Get footer copyright from config.json
  const copyrightConfig = footerConfig.copyright || {};
  const copyrightText = copyrightConfig.text || '';
  const linkText = copyrightConfig.linkText || siteName;
  const linkUrl = copyrightConfig.linkUrl || '';
  const footerLinkUrl = linkUrl && !linkUrl.match(/^https?:\/\//) ? 'https://' + linkUrl : linkUrl;
  
  // Get footer social icons from config.json
  const socialConfig = footerConfig.social || {};
  const icons = { spotify: 'fab fa-spotify', instagram: 'fab fa-instagram', facebook: 'fab fa-facebook', youtube: 'fab fa-youtube', discord: 'fab fa-discord', linkedin: 'fab fa-linkedin', github: 'fab fa-github', email: 'fas fa-envelope' };
  
  Object.keys(socialConfig).forEach(platform => {
    if (socialConfig[platform].enabled && socialConfig[platform].url && icons[platform]) {
      footerIconsHtml += '<a href="' + socialConfig[platform].url + '" target="_blank"><i class="' + icons[platform] + '"></i></a>';
    }
  });
  
  // Default footer icons if none configured
  if (!footerIconsHtml) {
    footerIconsHtml = '<a href="#"><i class="fab fa-spotify"></i></a>';
  }
  
  // Build page content
  if (editor.currentPage && editor.config.pages[editor.currentPage]) {
    const page = editor.config.pages[editor.currentPage];
    
    // Determine background
    if (page.settings && page.settings.background) {
      const bgPath = page.settings.background;
      bodyStyle = `background: url('../${bgPath}') no-repeat top center scroll !important; background-size: cover !important; background-color: #f8ede4 !important;`;
    } else if (editor.currentPage === 'index' && editor.config.site.homePageBg) {
      bodyStyle = `background: url('../${editor.config.site.homePageBg}') no-repeat top center scroll !important; background-size: cover !important; background-color: #f8ede4 !important;`;
    } else if (editor.currentPage !== 'index' && editor.config.site.otherPageBg) {
      bodyStyle = `background: url('../${editor.config.site.otherPageBg}') no-repeat top center scroll !important; background-size: cover !important; background-color: #f8ede4 !important;`;
    } else if (editor.config.site.defaultBg) {
      bodyStyle = `background: url('../${editor.config.site.defaultBg}') no-repeat top center scroll !important; background-size: cover !important; background-color: #f8ede4 !important;`;
    } else {
      bodyStyle = 'background-color: #f8ede4 !important;';
    }
    
    // Render elements
    page.elements.forEach(el => {
      let elHtml = '';
      if (typeof Elements !== 'undefined' && Elements.renderElement) {
        try {
          elHtml = Elements.renderElement(el);
        } catch(e) {
          console.warn('Preview: Error rendering element:', e);
        }
      }
      // Fix relative image paths
      if (elHtml) {
        elHtml = elHtml.replace(/src="assets\//g, 'src="../assets/');
        pageHtml += elHtml;
      }
    });
  } else {
    pageHtml = '<p style="padding:40px;text-align:center;color:#666;">Select a page to preview</p>';
    bodyStyle = 'background-color: #f8ede4 !important;';
  }
  
  // Build footer HTML - matching actual site structure
  let copyrightHTML;
  if (footerLinkUrl) {
    copyrightHTML = `${author} ${copyrightText} <a href="${footerLinkUrl}" target="_blank">${linkText}</a>`;
  } else {
    copyrightHTML = `${author} ${copyrightText} ${linkText}`;
  }
  
  const footerHtml = `
    <footer class="site-footer" style="margin-top: 60px;">
      <div class="footer-icons">${footerIconsHtml}</div>
      <div class="footer-main">
        <div class="footer-copyright">${copyrightHTML}</div>
      </div>
    </footer>
  `;
  
  // Build wrapper with body style
  const wrapperStyle = `style="${bodyStyle}"`;
  
  // Build complete HTML with all styling
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Bona+Nova:wght@400;700&family=Inter:wght@400;500&display=swap" rel="stylesheet">
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
      <link rel="stylesheet" href="../assets/css/styles.css">
      <link rel="stylesheet" href="../assets/css/mobile.css">
      <style>
        body { margin: 0; padding: 0; ${bodyStyle.replace('!important', '')} }
        .main-content { padding-top: 190px; }
        .content-wrapper { margin-top: 50px; }
        .preview-wrapper { max-width: 100%; margin: 0; padding: 0; }
      </style>
    </head>
    <body>
      ${navHtml}
      <div class="main-content">
        <div class="content-wrapper">
          <div class="preview-wrapper">
            ${pageHtml}
          </div>
        </div>
      </div>
      ${footerHtml}
    </body>
    </html>
  `;
}

/**
 * Open the preview modal
 * 
 * Generates the preview HTML for the current page and displays
 * it in the full-screen modal overlay.
 * 
 * @returns {void}
 * 
 * @example
 * openPreview();
 */
function openPreview() {
  const modal = document.getElementById('preview-modal');
  const body = document.getElementById('preview-body');
  
  if (!modal || !body) {
    console.warn('Preview modal elements not found');
    return;
  }
  
  // Reset session timer on preview open (user is active)
  if (window.CMS && typeof window.CMS.extendSession === 'function') {
    window.CMS.extendSession();
  }
  
  // Generate preview HTML
  const html = generatePreviewContent();
  
  // Use iframe for accurate rendering (loads all CSS properly)
  body.innerHTML = `<iframe srcdoc="${html.replace(/"/g, '&quot;').replace(/'/g, '&#39;')}" style="width:100%;height:100%;border:none;"></iframe>`;
  
  // Show the modal
  modal.style.display = 'block';
  
  // Prevent body scroll
  document.body.style.overflow = 'hidden';
  
  console.log('Preview: Opened modal for page:', window.editor?.currentPage || 'none');
}

/**
 * Close the preview modal
 * 
 * Hides the preview modal and restores body scroll.
 * 
 * @returns {void}
 * 
 * @example
 * closePreview();
 */
function closePreview() {
  const modal = document.getElementById('preview-modal');
  
  if (modal) {
    modal.style.display = 'none';
  }
  
  // Restore body scroll
  document.body.style.overflow = '';
  
  console.log('Preview: Closed modal');
}

// Export functions
export { openPreview, closePreview };
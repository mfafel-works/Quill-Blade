/**
 * =============================================================================
 * FOOTER.JS - Footer Module
 * =============================================================================
 * 
 * Handles footer rendering from configuration.
 * Includes copyright text, social links, and branding.
 * 
 * Functions:
 *   - applyFooterContent() - Render footer from config
 * 
 * Dependencies: App.config
 * Used by: index.js
 * 
 * =============================================================================
 */

/**
 * Apply footer content to the site
 * 
 * Renders the footer HTML based on configuration. Includes:
 * - Social media icons (from footer.social config)
 * - Copyright text with author and year
 * - Optional link in copyright text
 * 
 * If no footer config exists, renders default footer.
 * 
 * @returns {void}
 * 
 * @example
 * applyFooterContent(); // Renders footer to #footer-container
 */
function applyFooterContent() {
  const footerContainer = document.getElementById('footer-container');
  if (!footerContainer) return;

  // Get config values or defaults
  const site = App.config?.site || {};
  const footer = App.config?.footer || {};
  const year = new Date().getFullYear();

  // Build social icons HTML
  let socialIconsHtml = '';
  const socialIcons = {
    spotify: 'fab fa-spotify',
    linkedin: 'fab fa-linkedin-in',
    instagram: 'fab fa-instagram',
    discord: 'fab fa-discord',
    youtube: 'fab fa-youtube',
    facebook: 'fab fa-facebook',
    github: 'fab fa-github',
    email: 'fas fa-envelope'
  };

  // Add configured social icons
  if (footer.social) {
    Object.keys(footer.social).forEach(platform => {
      const social = footer.social[platform];
      if (social.enabled && social.url && socialIcons[platform]) {
        // Open external links in new tab
        const target = social.url.startsWith('http') ? 'target="_blank"' : '';
        socialIconsHtml += `<a href="${social.url}" aria-label="${platform}" ${target}><i class="${socialIcons[platform]}"></i></a>`;
      }
    });
  }

  // If no social icons configured, show default
  if (!socialIconsHtml) {
    socialIconsHtml = `
      <a href="#" aria-label="Spotify"><i class="fab fa-spotify"></i></a>
      <a href="#" aria-label="LinkedIn"><i class="fab fa-linkedin-in"></i></a>
      <a href="#" aria-label="Instagram"><i class="fab fa-instagram"></i></a>
      <a href="#" aria-label="Discord"><i class="fab fa-discord"></i></a>
      <a href="#" aria-label="YouTube"><i class="fab fa-youtube"></i></a>
    `;
  }

  // Build copyright text
  const author = footer.name || site.logoText || site.author || '';
  const copyrightText = footer.copyright?.text || `&copy; ${year}`;
  const linkText = footer.copyright?.linkText || site.brandName || site.name || '';
  const linkUrl = footer.copyright?.linkUrl || '';

  // Render copyright with optional link
  let copyrightHtml = `${author} ${copyrightText}`;
  if (linkUrl) {
    // Add https if needed
    const fullUrl = linkUrl.match(/^https?:\/\//) ? linkUrl : `https://${linkUrl}`;
    copyrightHtml += ` <a href="${fullUrl}" target="_blank">${linkText}</a>`;
  } else if (linkText) {
    copyrightHtml += ` ${linkText}`;
  }

  // Render footer HTML
  const footerHTML = `
    <footer>
      <div class="footer-icons">
        ${socialIconsHtml}
      </div>
      <div class="footer-main">
        <div class="footer-copyright">
          ${copyrightHtml}
        </div>
      </div>
    </footer>
  `;

  // Set HTML with Trusted Types support
  if (typeof trustedTypes !== 'undefined' && trustedTypes.createPolicy) {
    const policy = trustedTypes.createPolicy('site-policy', { createHTML: (s) => s });
    footerContainer.innerHTML = policy.createHTML(footerHTML);
  } else {
    footerContainer.innerHTML = footerHTML;
  }
}

// Export to window for global access
window.applyFooterContent = applyFooterContent;
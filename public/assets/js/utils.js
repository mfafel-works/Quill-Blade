/**
 * =============================================================================
 * UTILS.JS - Utility Functions Module
 * =============================================================================
 * 
 * Contains shared utility functions used throughout the application.
 * These are standalone functions that don't depend on App state.
 * 
 * Functions:
 *   - sanitize(str) - XSS prevention, escape HTML entities
 *   - sanitizeUrl(url) - Validate and sanitize URLs/hrefs
 * 
 * Dependencies: None
 * Used by: index.js (imports for use throughout app)
 * 
 * =============================================================================
 */

/**
 * XSS Sanitization - Prevents script injection
 * 
 * Removes or escapes dangerous HTML/JS from user input by converting
 * special characters to their HTML entity equivalents.
 * 
 * @param {string|null|undefined} str - Input string to sanitize
 * @returns {string} Sanitized string safe for HTML insertion
 * 
 * @example
 * const safe = sanitize(userInput);
 * element.innerHTML = safe;
 */
function sanitize(str) {
  if (str === null || str === undefined) return '';
  str = String(str);
  // Escape HTML entities to prevent XSS
  str = str.replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;')
            .replace(/\//g, '&#x2F;');
  return str;
}

/**
 * Sanitize URL - validates and sanitizes href/src attributes
 * 
 * Ensures URLs only use safe protocols (http, https, #, /).
 * Removes javascript: URLs and event handlers (onclick=, etc.)
 * 
 * @param {string} url - URL to sanitize
 * @returns {string} Safe URL or '#' if invalid
 * 
 * @example
 * const safeLink = sanitizeUrl(userProvidedUrl);
 * anchor.href = safeLink;
 */
function sanitizeUrl(url) {
  if (!url) return '#';
  url = String(url).trim();
  // Only allow safe protocols
  if (url.startsWith('http://') || url.startsWith('https://') ||
      url.startsWith('#') || url.startsWith('/')) {
    return url.replace(/javascript:/gi, '').replace(/on\w+=/gi, '');
  }
  return '#';
}

// Export to window for global access
window.sanitize = sanitize;
window.sanitizeUrl = sanitizeUrl;

/**
 * Trusted Types Policy for DOM manipulation
 * 
 * Creates a policy to convert strings to TrustedHTML, which browsers
 * require for modern security. Falls back to plain string for older browsers.
 * 
 * @returns {Object} - { policy: TrustedTypePolicy or null, createHTML: function }
 */
function createTrustedTypesPolicy() {
  if (typeof trustedTypes !== 'undefined' && trustedTypes.createPolicy) {
    try {
      const policy = trustedTypes.createPolicy('site-policy', {
        createHTML: (htmlString) => htmlString
      });
      return { policy, createHTML: (str) => policy.createHTML(str) };
    } catch (e) {
      console.warn('[Utils] Trusted Types policy creation failed:', e);
    }
  }
  return { policy: null, createHTML: (str) => str };
}

// Create and export the trusted types policy
const trustedTypesPolicy = createTrustedTypesPolicy();
window.trustedTypesPolicy = trustedTypesPolicy;
window.safeSetHTML = function(element, htmlString) {
  if (trustedTypesPolicy.policy && element) {
    element.innerHTML = trustedTypesPolicy.createHTML(htmlString);
  } else {
    element.innerHTML = htmlString;
  }
};

// Create TrustedScript policy for external scripts (Cloudflare, etc.)
if (typeof trustedTypes !== 'undefined' && trustedTypes.createPolicy) {
  try {
    const scriptPolicy = trustedTypes.createPolicy('script-policy', {
      createScript: (script) => script,
      createScriptURL: (url) => url
    });
    window.trustedScriptPolicy = scriptPolicy;
  } catch (e) {
    console.warn('[Utils] TrustedScript policy creation failed:', e);
  }
}
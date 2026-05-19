/**
 * =============================================================================
 * TURNSTILE.JS - Cloudflare Turnstile Module
 * =============================================================================
 * 
 * Handles Cloudflare Turnstile widget initialization for forms.
 * Turnstile provides bot protection without user friction.
 * 
 * Functions:
 *   - init() - Initialize Turnstile widgets on page
 * 
 * Configuration:
 *   - TURNSTILE_SITE_KEY - Your Turnstile site key (from Cloudflare)
 * 
 * How it works:
 *   1. Widget renders in .cf-turnstile containers
 *   2. User completes challenge (invisible or visible)
 *   3. Token generated and stored in hidden input
 *   4. Token submitted with form data
 *   5. Worker verifies token server-side
 * 
 * Dependencies: 
 *   - turnstile script loaded in HTML (?render=explicit)
 *   - TURNSTILE_SITE_KEY global
 * 
 * Used by: forms.js
 * 
 * =============================================================================
 */

/**
 * Turnstile configuration
 * 
 * Your Cloudflare Turnstile site key.
 * Get it from: Cloudflare Dashboard → Turnstile → Add site
 */
const TURNSTILE_SITE_KEY = '0x4AAAAAAA_TURNSTILE_SITE_KEY_HERE';

/**
 * Initialize Turnstile widgets
 * 
 * Scans for .cf-turnstile containers and renders widgets.
 * Uses explicit rendering mode for dynamic content.
 * 
 * The widget:
 * - Generates a token on success
 * - Stores token in hidden input (cf-turnstile-response)
 * - Calls callbacks on success, error, or expiration
 * 
 * @returns {void}
 * 
 * @example
 * Turnstile.init(); // Renders widgets in .cf-turnstile containers
 */
const Turnstile = {
  init() {
    // Clear previous initialization flags and remove old widgets
    document.querySelectorAll('.cf-turnstile').forEach(container => {
      const iframe = container.querySelector('iframe');
      if (iframe) iframe.remove();
      delete container.dataset.initialized;
    });

    // Wait for Turnstile script to load
    const checkAndRender = () => {
      // Check if turnstile is available
      if (typeof turnstile === 'undefined') {
        // Script not loaded yet, try again in 100ms
        setTimeout(checkAndRender, 100);
        return;
      }
      
      // Find all Turnstile containers
      const containers = document.querySelectorAll('.cf-turnstile');
      
      if (containers.length === 0) {
        return;
      }
      
      containers.forEach((container, index) => {
        // Skip already initialized containers
        if (container.dataset.initialized) {
          return;
        }
        
        // Get associated form and site key
        const form = container.closest('form');
        const sitekey = container.dataset.sitekey || window.TURNSTILE_SITE_KEY;
        
        // Render Turnstile widget
        turnstile.render(container, {
          sitekey: sitekey,
          theme: 'light',
          mode: 'managed',
          appearance: 'always',
          // Success callback - store token in form
          callback: (token) => {
            if (form) {
              // Create or update hidden input with token
              let hiddenInput = form.querySelector('input[name="cf-turnstile-response"]');
              if (!hiddenInput) {
                hiddenInput = document.createElement('input');
                hiddenInput.type = 'hidden';
                hiddenInput.name = 'cf-turnstile-response';
                form.appendChild(hiddenInput);
              }
              hiddenInput.value = token;
            }
          },
          // Error callback
          'error-callback': (errorCode) => {
            console.error('[Turnstile] ERROR callback - Error code:', errorCode);
          },
          // Expiration callback - clear token
          'expired-callback': () => {
            if (form) {
              const hiddenInput = form.querySelector('input[name="cf-turnstile-response"]');
              if (hiddenInput) hiddenInput.value = '';
            }
          }
        });
        
        // Mark as initialized
        container.dataset.initialized = 'true';
      });
    };
    
    // Start checking for Turnstile
    checkAndRender();
  },

  /**
   * Check if a form has a valid Turnstile token
   * @param {HTMLFormElement} form - The form to check
   * @returns {boolean} - True if form has a valid token
   */
  hasToken(form) {
    if (!form) return false;
    const tokenInput = form.querySelector('input[name="cf-turnstile-response"]');
    return tokenInput && tokenInput.value && tokenInput.value.length > 0;
  },

  /**
   * Force re-initialization of all Turnstile widgets on a form
   * @param {HTMLFormElement} form - The form to re-init widgets for
   */
  refreshForm(form) {
    if (!form) return;
    const containers = form.querySelectorAll('.cf-turnstile');
    containers.forEach(container => {
      // Clear the initialized flag so it will be re-rendered
      delete container.dataset.initialized;
      // Also remove any existing iframe (the Turnstile widget)
      const iframe = container.querySelector('iframe');
      if (iframe) {
        iframe.remove();
      }
    });
    // Re-init all widgets
    this.init();
  }
};

// Export to window for global access
window.Turnstile = Turnstile;
window.TURNSTILE_SITE_KEY = TURNSTILE_SITE_KEY;
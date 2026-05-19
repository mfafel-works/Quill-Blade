/**
 * =============================================================================
 * SETTINGS.JS - Site Settings Module
 * =============================================================================
 * 
 * Handles site-wide settings and background configuration.
 * Applies favicon, title, and page backgrounds based on config.
 * 
 * Functions:
 *   - applySiteSettings() - Apply favicon, title, and meta tags
 *   - applyBackground() - Set page background from config
 * 
 * Dependencies: App.config
 * Used by: index.js
 * 
 * =============================================================================
 */

/**
 * Apply site-wide settings from configuration
 * 
 * Sets the page title, favicon, and other meta tags from config.
 * Called on initial page load to configure the document head.
 * 
 * @returns {void}
 * 
 * @example
 * applySiteSettings(); // Sets title, favicon, etc.
 */
function applySiteSettings() {
  if (!App.config?.site) return;

  const { site } = App.config;

  // Set page title
  if (site.title) {
    document.title = site.title;
  }

  // Set favicon
  if (site.favicon) {
    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon) {
      favicon.href = site.favicon;
    }
  }
}

/**
 * Apply background image to the page
 * 
 * Sets the page background based on current page and config.
 * Uses different backgrounds for homepage vs other pages.
 * Also applies background color and overlay.
 * 
 * Background priority:
 * 1. Page-specific setting (page.settings.background)
 * 2. Homepage default (site.homePageBg)
 * 3. Other page default (site.otherPageBg)
 * 4. Fallback (site.defaultBg)
 * 
 * @returns {void}
 * 
 * @example
 * applyBackground(); // Sets page background
 */
function applyBackground() {
  if (!App.config?.site) return;

  const currentPage = getCurrentPage();
  let bgUrl = '';

  // Check if current page has a specific background setting
  const pageConfig = App.config.pages?.[currentPage];
  if (pageConfig?.settings?.background) {
    bgUrl = pageConfig.settings.background;
  } 
  // Homepage background
  else if (currentPage === 'index' && App.config.site.homePageBg) {
    bgUrl = App.config.site.homePageBg;
  }
  // Other pages background
  else if (currentPage !== 'index' && App.config.site.otherPageBg) {
    bgUrl = App.config.site.otherPageBg;
  }
  // Default fallback
  else if (App.config.site.defaultBg) {
    bgUrl = App.config.site.defaultBg;
  }

  // Apply background to body if we have one
  if (bgUrl) {
    document.body.style.backgroundImage = `url('${bgUrl}')`;
    document.body.style.backgroundRepeat = 'no-repeat';
    document.body.style.backgroundPosition = 'top center';
    document.body.style.backgroundAttachment = 'scroll';
    document.body.style.backgroundSize = 'cover';
  }

  // Ensure background color is set
  document.body.style.backgroundColor = document.body.style.backgroundColor || '#f8ede4';
}

// Export to window for global access
window.applySiteSettings = applySiteSettings;
window.applyBackground = applyBackground;
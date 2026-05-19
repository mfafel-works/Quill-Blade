/**
 * =============================================================================
 * ROUTER.JS - SPA Router Module
 * =============================================================================
 * 
 * Handles hash-based routing for the single-page application.
 * Monitors URL hash changes and triggers page re-renders.
 * 
 * Functions:
 *   - initRouter() - Set up hashchange listener
 *   - getCurrentPage() - Get current page from URL hash
 *   - navigateTo(page) - Navigate to a specific page
 *   - scrollToTop() - Smooth scroll to top on page change
 * 
 * Dependencies: None (standalone)
 * Used by: index.js (imports into App object)
 * 
 * =============================================================================
 */

/**
 * Initialize the hash-based router
 * 
 * Sets up an event listener for hash changes. When the URL hash changes
 * (e.g., from #index to #about), the page re-renders and nav updates.
 * If no hash exists on page load, defaults to #index.
 * 
 * @returns {void}
 * 
 * @example
 * initRouter(); // Sets up hashchange listener
 */
function initRouter() {
  window.addEventListener('hashchange', () => {
    scrollToTop();
    // The renderPage and setActiveNav will be called by the hashchange handler
    // in the actual app flow - this module just handles the routing basics
  });
  // Default to index if no hash
  if (!window.location.hash) {
    window.location.hash = '#index';
  }
}

/**
 * Get the current page name from URL hash
 * 
 * Extracts the page identifier from the URL hash (without the #).
 * Defaults to 'index' if no hash is present.
 * 
 * @returns {string} Current page name (e.g., 'index', 'about', 'podcast')
 * 
 * @example
 * const page = getCurrentPage(); // Returns 'about' for #about
 */
function getCurrentPage() {
  const hash = window.location.hash.replace('#', '') || 'index';
  return hash;
}

/**
 * Navigate to a specific page
 * 
 * Changes the URL hash to navigate to a different page.
 * This will trigger the hashchange event and re-render.
 * 
 * @param {string} page - Page name to navigate to (without #)
 * @returns {void}
 * 
 * @example
 * navigateTo('podcast'); // Changes URL to #podcast
 */
function navigateTo(page) {
  window.location.hash = '#' + page;
}

/**
 * Smooth scroll to top of page
 * 
 * Called when navigating between pages to ensure the user
 * starts at the top of the new page content.
 * 
 * @returns {void}
 * 
 * @example
 * scrollToTop(); // Smooth scrolls to top
 */
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Export to window for global access
window.initRouter = initRouter;
window.getCurrentPage = getCurrentPage;
window.navigateTo = navigateTo;
window.scrollToTop = scrollToTop;
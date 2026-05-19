/**
 * =============================================================================
 * INDEX.JS - Main Application Entry Point
 * =============================================================================
 * 
 * This is the main entry point for the Quill & Blade website.
 * It imports all modules and initializes the application.
 * 
 * Loaded in index.html:
 *   <script src="assets/js/elements.js"></script>
 *   <script src="assets/js/index.js" type="module"></script>
 * 
 * Module Structure:
 *   - router.js    - Hash-based routing
 *   - nav.js       - Navigation rendering
 *   - settings.js  - Site settings and background
 *   - footer.js    - Footer rendering
 *   - pages.js     - Page and element rendering
 *   - forms.js     - Form handling
 *   - form-handler.js - API submission
 *   - turnstile.js - Bot protection
 *   - utils.js     - Utility functions
 * 
 * Global Dependencies:
 *   - Elements (from elements.js - must be loaded first)
 * 
 * =============================================================================
 */

// All functions are available via window (loaded as regular scripts)
// Use window.X directly throughout this file

/**
 * Main Application Object
 * 
 * Coordinates all site functionality including:
 * - Configuration loading
 * - Routing and navigation
 * - Page rendering
 * - Form handling
 * - Site settings
 */
const App = {
  config: null,
  configPath: '../assets/data/config.json',

  /**
   * Initialize the application
   * 
   * Loads configuration, sets up routing, renders initial page.
   * Called automatically on DOM ready.
   * 
   * @returns {void}
   */
  async init() {
    this.showLoading(true);
    try {
      // Load configuration
      const response = await fetch(this.configPath);
      if (!response.ok) throw new Error('Config not found');
      this.config = await response.json();
      
      // Initialize routing
      this.initRouter();
      
      // Apply site components
      this.applyNav();
      this.applySiteSettings();
      this.applyBackground();
      this.renderPage();
      this.applyFooterContent();
      this.setActiveNav();
      
      // Initialize form handling
      this.initFormHandlers();
      
      // Initialize Turnstile if present
      this.initTurnstile();
      
      // Hide loading indicator
      this.showLoading(false);
    } catch (e) {
      console.error('App: Failed to load config', e);
      this.showLoading(false);
    }
  },

  /**
   * Initialize hash-based router
   * Sets up listener for URL changes
   */
  initRouter() {
    window.addEventListener('hashchange', () => {
      this.scrollToTop();
      this.applyBackground();
      this.renderPage();
      this.setActiveNav();
      this.applyNav();
      this.initTurnstile();
      this.initFormHandlers();
    });
    if (!window.location.hash) {
      window.location.hash = '#index';
    }
  },

  /**
   * Get current page from URL hash
   */
  getCurrentPage() {
    const hash = window.location.hash.replace('#', '') || 'index';
    return hash;
  },

  /**
   * Navigate to a page
   */
  navigateTo(page) {
    window.location.hash = '#' + page;
  },

  /**
   * Scroll to top of page
   */
  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  /**
   * Show/hide loading indicator
   */
  showLoading(show) {
    const indicator = document.getElementById('loading-indicator');
    if (indicator) {
      indicator.style.display = show ? 'flex' : 'none';
    }
  },

  /**
   * Render the current page
   */
  renderPage() {
    window.renderPage();
  },

  /**
   * Render page navigation
   */
  renderPageNavigation() {
    window.renderPageNavigation();
  },

  /**
   * Apply background image
   */
  applyBackground() {
    window.applyBackground();
  },

  /**
   * Apply navigation
   */
  applyNav() {
    window.applyNav();
  },

  /**
   * Set active nav link
   */
  setActiveNav() {
    window.setActiveNav();
  },

  /**
   * Apply site settings
   */
  applySiteSettings() {
    window.applySiteSettings();
  },

  /**
   * Apply footer content
   */
  applyFooterContent() {
    window.applyFooterContent();
  },

  /**
   * Initialize form handlers
   */
  initFormHandlers() {
    if (typeof window.Forms !== 'undefined' && window.Forms.initFormHandlers) {
      window.Forms.initFormHandlers();
    }
  },

  /**
   * Handle form submission
   */
  handleFormSubmit(e) {
    if (typeof window.Forms !== 'undefined' && window.Forms.handleFormSubmit) {
      window.Forms.handleFormSubmit(e);
    }
  },

  /**
   * Initialize Turnstile widgets
   */
  initTurnstile() {
    if (window.Turnstile && typeof window.Turnstile.init === 'function') {
      window.Turnstile.init();
    }
  }
};

// Expose App globally for onclick handlers and debugging
window.App = App;
window.navigateTo = window.navigateTo;
window.getCurrentPage = window.getCurrentPage;

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => App.init());
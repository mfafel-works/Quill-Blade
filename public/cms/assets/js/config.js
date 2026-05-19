/**
 * =============================================================================
 * CONFIG.JS - CMS Configuration and Site Rendering Module
 * =============================================================================
 * 
 * This module handles configuration management and site rendering for the CMS.
 * It includes the default configuration, config loading, and functions to apply
 * site settings, navigation, footer, and page elements to the preview.
 * 
 * Dependencies:
 *   - auth.js (CMS object with config property)
 *   - Elements.renderElement() (from elements.js)
 * 
 * Public API:
 *   - DEFAULT_CONFIG - Default site configuration object
 *   - loadConfig() - Load configuration from config.json
 *   - getCurrentPage() - Get current page identifier from URL
 *   - CMS.applySiteSettings() - Apply site title to document
 *   - CMS.applyNav() - Render navigation from config
 *   - CMS.applyFooterContent() - Render footer from config
 *   - CMS.applyPageElements() - Render page elements from config
 *   - CMS.renderPageNavigation() - Render page navigation between siblings/children
 *   - CMS.renderElementHTML() - Proxy to Elements.renderElement()
 * 
 * =============================================================================
 */

// Import CMS from auth.js so we can add methods to it
import { CMS } from './auth.js';

/**
 * Default Site Configuration
 * 
 * This is the fallback configuration used when config.json cannot be loaded.
 * Defines default values for site title, navigation items, footer, and page
 * element placeholders.
 * 
 * Structure:
 * - site.title: Browser document title
 * - nav.items: Array of navigation link objects (label, href, class)
 * - footer.copyright: Copyright text and link configuration
 * - footer.social: Social media link configurations
 * - pages: Default page elements configuration
 * 
 * @type {Object}
 */
const DEFAULT_CONFIG = {
  site: { title: "By Quill & Blade" },
  nav: {
    items: [
      { label: "Home", href: "index", class: "nav-home" },
      { label: "About", href: "about", class: "nav-about" },
      { label: "Research", href: "research", class: "nav-research" },
      { label: "Podcast", href: "podcast", class: "nav-podcast" },
      { label: "Books", href: "books", class: "nav-books" },
      { label: "Contact", href: "contact", class: "nav-contact" },
      { label: "Sign Up", href: "signup", class: "button nav-signup" }
    ]
  },
  footer: {
    copyright: { text: "© 2026", linkText: "By Quill & Blade", linkUrl: "" },
    social: {
      spotify: { enabled: false, url: "" },
      linkedin: { enabled: false, url: "" },
      instagram: { enabled: false, url: "" },
      discord: { enabled: false, url: "" },
      youtube: { enabled: false, url: "" }
    }
  },
  pages: {
    index: {
      settings: { background: "", parentPage: null, sortOrder: 1 },
      elements: [
        { id: "1", type: "centered-banner", props: { heading: "Welcome", subheading: "", ctaText: "", ctaLink: "" } }
      ]
    }
  },
  pageSettings: {}
};

/**
 * Get the current page identifier from URL
 * 
 * Checks for hash-based routing first (e.g., #about), then falls back to
 * pathname-based routing (e.g., /path/to/page.html). Used to determine
 * which page configuration to load for the preview.
 * 
 * Priority:
 * 1. URL hash (e.g., #podcast -> "podcast")
 * 2. Filename from pathname (e.g., /about.html -> "about")
 * 3. Default to "index"
 * 
 * @returns {string} The current page identifier (without .html extension)
 * 
 * @example
 * // URL: example.com/cms-editor.html#about
 * getCurrentPage(); // Returns: "about"
 * 
 * // URL: example.com/books.html
 * getCurrentPage(); // Returns: "books"
 */
function getCurrentPage() {
  // Check for hash first (single-page routing)
  const hash = window.location.hash.replace('#', '');
  if (hash) return hash;

  // Fall back to pathname (multi-page routing)
  const path = window.location.pathname;
  const page = path.split('/').pop()?.replace('.html', '') || 'index';
  return page;
}

/**
 * Apply site settings to the document
 * 
 * Updates the browser document title based on the site.title property
 * in the configuration. Called when loading the editor to ensure the
 * preview reflects the configured site title.
 * 
 * @returns {void}
 * 
 * @example
 * // Config: { site: { title: "My Website" } }
 * CMS.applySiteSettings();
 * // Document title is now "My Website"
 */
CMS.applySiteSettings = function() {
  if (!this.config?.site) return;
  document.title = this.config.site.title;
};

/**
 * Apply navigation from configuration
 * 
 * Renders navigation items from config.nav.items into the .nav-links
 * container in the preview. Handles both regular links and button-style
 * links (based on class name containing "button").
 * 
 * Features:
 * - Automatically adds "active" class to current page
 * - Supports button-style links (e.g., "Sign Up" button)
 * - Maps href to appropriate link format
 * 
 * @returns {void}
 * 
 * @example
 * // Config has nav.items array
 * CMS.applyNav();
 * // .nav-links container now contains rendered nav items
 */
CMS.applyNav = function() {
  if (!this.config?.nav?.items) return;
  const navLinks = document.querySelector('.nav-links');
  if (!navLinks) return;
  
  // Build navigation HTML from config items
  navLinks.innerHTML = this.config.nav.items.map(item => {
    const isButton = item.class?.includes('button');
    const activeClass = getCurrentPage() === item.href.replace('.html','') ? 'active' : '';
    
    if (isButton) {
      return `<li><a href="${item.href}" class="button ${item.class || ''} ${activeClass}">${item.label}</a></li>`;
    }
    return `<li><a href="${item.href}" class="${item.class || ''} ${activeClass}">${item.label}</a></li>`;
  }).join('');
};

/**
 * Apply footer content from configuration
 * 
 * Renders the footer copyright text based on config.footer.copyright.
 * Uses site.name or site.author as fallback for the link text.
 * 
 * Configuration Properties:
 * - footer.copyright.text: Copyright text (e.g., "© 2026")
 * - footer.copyright.linkText: Text for the link
 * - footer.copyright.linkUrl: URL for the link (optional)
 * - site.logoText / site.author: Fallback author name
 * 
 * @returns {void}
 * 
 * @example
 * CMS.applyFooterContent();
 * // Footer element updated with configured copyright text
 */
CMS.applyFooterContent = function() {
  if (!this.config?.footer?.copyright) return;
  const footer = document.querySelector('.footer-copyright');
  if (!footer) return;
  
  const copyright = this.config.footer.copyright;
  const author = this.config.footer?.name || this.config.site?.logoText || this.config.site?.author || '';
  const siteName = this.config.site?.brandName || this.config.site?.name || '';
  const year = new Date().getFullYear();
  
  const copyrightText = copyright.text || `&copy; ${year}`;
  const linkText = copyright.linkText || siteName;
  const linkUrl = copyright.linkUrl || '';
  
  // Render with or without link based on linkUrl
  if (linkUrl) {
    footer.innerHTML = `${author} ${copyrightText} <a href="${linkUrl}">${linkText}</a>`;
  } else {
    footer.innerHTML = `${author} ${copyrightText} ${linkText}`;
  }
};

/**
 * Placeholder for applying page-specific content
 * 
 * This function is reserved for future implementation of applying
 * dynamic page content from configuration. Currently a no-op.
 * 
 * @returns {void}
 */
CMS.applyPageContent = function() {
  // Reserved for future implementation
};

/**
 * Apply page elements from configuration
 * 
 * Loads elements for the current page from config.pages or config.pageElements
 * and renders them into the preview containers. Elements are distributed across
 * three container areas (top, middle, bottom) based on their index.
 * 
 * Container Distribution:
 * - Index 0-1: Top container (#page-elements-container-top)
 * - Index 2-4: Middle container (#page-elements-container-middle)
 * - Index 5+: Bottom container (#page-elements-container-bottom)
 * 
 * Falls Back To:
 * 1. config.pages[currentPage].elements
 * 2. config.pageElements[currentPage]
 * 
 * @returns {void}
 * 
 * @example
 * // Current page: "index"
 * // Config has index page with elements array
 * CMS.applyPageElements();
 * // Elements rendered into appropriate containers
 */
CMS.applyPageElements = function() {
  const page = getCurrentPage();
  let pageElements = this.config?.pages?.[page]?.elements;
  
  // Try alternate location
  if (!pageElements || pageElements.length === 0) {
    pageElements = this.config?.pageElements?.[page];
  }
  if (!pageElements || pageElements.length === 0) return;
  
  // Safety check: ensure Elements is loaded
  if (typeof Elements === 'undefined' || !Elements.renderElement) {
    console.warn('CMS: Elements not loaded yet');
    return;
  }
  
  // Get container elements
  const topContainer = document.getElementById('page-elements-container-top');
  const middleContainer = document.getElementById('page-elements-container-middle');
  const bottomContainer = document.getElementById('page-elements-container-bottom');
  
  let topHtml = '', middleHtml = '', bottomHtml = '';
  
  // Distribute elements into containers based on index
  pageElements.forEach((element, index) => {
    try {
      const html = Elements.renderElement(element);
      if (index < 2) {
        topHtml += html;
      } else if (index < 5) {
        middleHtml += html;
      } else {
        bottomHtml += html;
      }
    } catch (e) {
      console.warn('CMS: Error rendering element:', e);
    }
  });
  
  // Render to containers
  if (topContainer) topContainer.innerHTML = topHtml;
  if (middleContainer) middleContainer.innerHTML = middleHtml;
  if (bottomContainer) bottomContainer.innerHTML = bottomHtml;
  
  // Also render page navigation
  this.renderPageNavigation();
};

/**
 * Render page navigation between siblings or to children
 * 
 * Creates navigation links for multi-page sites. Two modes:
 * 
 * Parent Page Mode:
 * - Shows "Next →" link to first child page
 * - Only appears if page has children
 * 
 * Child Page Mode:
 * - Shows "← Previous" and "Next →" links
 * - Shows page indicator (e.g., "2 / 5")
 * - Only appears if page has siblings
 * 
 * Sorting: Uses page.settings.sortOrder for ordering
 * 
 * @returns {void}
 * 
 * @example
 * // On parent page "books" with children "book1", "book2"
 * CMS.renderPageNavigation();
 * // Renders "Next →" link to first child
 * 
 * // On child page "book2" with siblings book1-5
 * CMS.renderPageNavigation();
 * // Renders "← Previous  2 / 5  Next →"
 */
CMS.renderPageNavigation = function() {
  const page = getCurrentPage();
  const pageData = this.config?.pages?.[page];
  if (!pageData) return;
  
  // Remove any existing page navigation first to prevent duplicates
  const existingNav = document.querySelector('.page-navigation');
  if (existingNav) existingNav.remove();
  
  const parentPage = pageData.settings?.parentPage;
  let navHtml = '<div class="page-navigation"><div class="page-nav-inner">';
  let hasNav = false;
  
  // Case 1: Parent page - show "Next →" to first child
  if (!parentPage) {
    const children = Object.keys(this.config.pages)
      .filter(p => this.config.pages[p].settings?.parentPage === page)
      .sort((a, b) => (this.config.pages[a].settings?.sortOrder || 1) - (this.config.pages[b].settings?.sortOrder || 1));
    
    if (children.length > 0) {
      const firstChild = children[0];
      navHtml += `<span class="page-nav-spacer"></span><a href="#${firstChild}" class="page-nav-next">Next →</a>`;
      hasNav = true;
    }
  }
  // Case 2: Child page - show parent as page 1, then all children as subsequent pages
  else {
    const children = Object.keys(this.config.pages)
      .filter(p => this.config.pages[p].settings?.parentPage === parentPage)
      .sort((a, b) => (this.config.pages[a].settings?.sortOrder || 1) - (this.config.pages[b].settings?.sortOrder || 1));
    
    // Include parent as page 1 in the sequence
    const sequence = [parentPage, ...children];
    const currentIndex = sequence.indexOf(page);
    
    if (sequence.length >= 1) {
      const pageNum = currentIndex + 1;
      const totalPages = sequence.length;
      
      // prevPage: parent page is index 0, first child is index 1
      const prevPage = currentIndex > 0 ? sequence[currentIndex - 1] : null;
      const nextPage = currentIndex < sequence.length - 1 ? sequence[currentIndex + 1] : null;
      
      if (prevPage) {
        navHtml += `<a href="#${prevPage}" class="page-nav-prev">← Previous</a>`;
      }
      
      // Sliding window pagination (3 pages visible)
      const windowSize = 3;
      let startPage = currentIndex;
      
      // Shift back if at end to show last 3 pages
      if (startPage + windowSize > sequence.length) {
        startPage = sequence.length - windowSize;
      }
      if (startPage < 0) startPage = 0;
      
      let endPage = Math.min(startPage + windowSize - 1, sequence.length - 1);
      
      // Show page 1 always if not in window
      if (startPage > 0) {
        if (startPage > 1) {
          navHtml += `<a href="#${sequence[0]}" class="page-nav-page-num">1</a>`;
          navHtml += ` <span class="page-nav-ellipsis">...<div class="page-nav-dropdown">`;
          for (let i = 1; i < startPage; i++) {
            const pageLabel = i + 1;
            if (i === currentIndex) {
              navHtml += `<span class="page-nav-page-num current">${pageLabel}</span>`;
            } else {
              navHtml += `<a href="#${sequence[i]}" class="page-nav-page-num">${pageLabel}</a>`;
            }
          }
          navHtml += `</div></span>`;
        } else {
          navHtml += `<a href="#${sequence[0]}" class="page-nav-page-num">1</a>`;
        }
      }
      
      // Show visible window pages
      let firstInWindow = true;
      for (let i = startPage; i <= endPage; i++) {
        const pageInSeq = sequence[i];
        const pageLabel = i + 1;
        if (!firstInWindow) navHtml += ' ';
        firstInWindow = false;
        
        if (i === currentIndex) {
          navHtml += `<span class="page-nav-page-num current">${pageLabel}</span>`;
        } else {
          navHtml += `<a href="#${pageInSeq}" class="page-nav-page-num">${pageLabel}</a>`;
        }
      }
      
      // Show ellipsis and last page if needed
      if (endPage < sequence.length - 1) {
        if (endPage + 1 < sequence.length - 1) {
          navHtml += ` <span class="page-nav-ellipsis">...<div class="page-nav-dropdown">`;
          for (let i = endPage + 1; i < sequence.length - 1; i++) {
            const pageLabel = i + 1;
            if (i === currentIndex) {
              navHtml += `<span class="page-nav-page-num current">${pageLabel}</span>`;
            } else {
              navHtml += `<a href="#${sequence[i]}" class="page-nav-page-num">${pageLabel}</a>`;
            }
          }
          navHtml += `</div></span>`;
        }
        
        const lastPageIndex = sequence.length - 1;
        const lastPageLabel = sequence.length;
        navHtml += ` <a href="#${sequence[lastPageIndex]}" class="page-nav-page-num">${lastPageLabel}</a>`;
      }
      
      if (nextPage) {
        navHtml += `<a href="#${nextPage}" class="page-nav-next">Next →</a>`;
        hasNav = true;
      }
    }
  }
  
  navHtml += '</div></div>';
  
  // Insert navigation before footer
  if (hasNav) {
    const footer = document.querySelector('footer');
    if (footer) {
      footer.insertAdjacentHTML('beforebegin', navHtml);
    }
  }
};

/**
 * Proxy function to render element HTML
 * 
 * Delegates to Elements.renderElement() for rendering any element
 * to HTML. Used by external code to render elements programmatically.
 * 
 * @param {Object} element - Element object with type and props
 * @returns {string} HTML string representation of the element
 * 
 * @example
 * const element = { type: 'centered-banner', props: { heading: 'Welcome' } };
 * const html = CMS.renderElementHTML(element);
 */
CMS.renderElementHTML = function(element) {
  // Safety check: ensure Elements is loaded
  if (typeof Elements === 'undefined' || !Elements.renderElement) {
    console.warn('CMS.renderElementHTML: Elements not loaded');
    return '';
  }
  try {
    return Elements.renderElement(element);
  } catch (e) {
    console.warn('CMS.renderElementHTML: Error rendering element:', e);
    return '';
  }
};

export { DEFAULT_CONFIG, getCurrentPage };
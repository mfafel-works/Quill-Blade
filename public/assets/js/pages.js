/**
 * =============================================================================
 * PAGES.JS - Page Rendering Module
 * =============================================================================
 * 
 * Handles rendering of pages and their elements from configuration.
 * Manages page navigation tabs and element container distribution.
 * 
 * Functions:
 *   - renderPage() - Render current page content
 *   - renderPageNavigation() - Render page tabs in editor
 *   - renderPageElement(element, index) - Render a single element
 * 
 * Dependencies:
 *   - App.config (page data)
 *   - Elements (from elements.js - element rendering)
 *   - getCurrentPage() from router.js
 *   - sanitize() from utils.js
 * 
 * Used by: index.js
 * 
 * =============================================================================
 */

/**
 * Render the current page based on URL hash
 * 
 * Determines current page from URL, loads page config,
 * and renders all elements in appropriate containers.
 * 
 * Page structure (3 containers):
 * - Top container (#page-elements-container-top)
 * - Middle container (#page-elements-container-middle)  
 * - Bottom container (#page-elements-container-bottom)
 * 
 * Distribution:
 * - Index 0-1: Top container
 * - Index 2-4: Middle container
 * - Index 5+: Bottom container
 * 
 * @returns {void}
 * 
 * @example
 * renderPage(); // Renders current page elements
 */
function renderPage() {
  const currentPage = getCurrentPage();
  const pageConfig = App.config.pages?.[currentPage];

  // Get the three containers
  const topContainer = document.getElementById('page-elements-container-top');
  const middleContainer = document.getElementById('page-elements-container-middle');
  const bottomContainer = document.getElementById('page-elements-container-bottom');

  // Helper for safe innerHTML with Trusted Types support
  const setHTML = (el, html) => {
    if (el) {
      if (typeof trustedTypes !== 'undefined' && trustedTypes.createPolicy) {
        const policy = trustedTypes.createPolicy('site-policy', { createHTML: (s) => s });
        el.innerHTML = policy.createHTML(html);
      } else {
        el.innerHTML = html;
      }
    }
  };

  // Clear all containers first
  if (topContainer) setHTML(topContainer, '');
  if (middleContainer) setHTML(middleContainer, '');
  if (bottomContainer) setHTML(bottomContainer, '');

  // If no page config, show error or empty state
  if (!pageConfig) {
    return;
  }

  // Get elements for this page
  const elements = pageConfig.elements || [];

  // Distribute elements into containers based on index
  elements.forEach((element, index) => {
    const html = renderPageElement(element, index);
    
    if (index <= 1 && topContainer) {
      // First 2 elements go to top
      setHTML(topContainer, topContainer.innerHTML + html);
    } else if (index <= 4 && middleContainer) {
      // Elements 2-4 go to middle
      setHTML(middleContainer, middleContainer.innerHTML + html);
    } else if (bottomContainer) {
      // Remaining elements go to bottom
      setHTML(bottomContainer, bottomContainer.innerHTML + html);
    }
  });
}

/**
 * Render a single page element
 * 
 * Uses the Elements.renderElement() function from elements.js
 * to generate HTML for the element. Adds animation class based
 * on element position for staggered reveal effect.
 * 
 * @param {Object} element - Element configuration from config
 * @param {number} index - Element index in page
 * @returns {string} HTML string for the element
 * 
 * @example
 * const html = renderPageElement({ type: 'hero', props: {...} }, 0);
 */
function renderPageElement(element, index) {
  if (!element) return '';
  
  const type = element.type || '';
  const props = element.props || {};
  
  // Add staggered animation class based on index
  const animClass = `animate-element animate-delay-${(index % 5)}`;
  
  // Use external Elements renderer if available
  if (typeof Elements?.renderElement === 'function') {
    return Elements.renderElement({ type, props }, animClass);
  }
  
  // Fallback: simple div if Elements not loaded
  return `<div class="content-section ${animClass}"><p>Element: ${type}</p></div>`;
}

/**
 * Render page navigation tabs for editor
 * 
 * Creates the page tab navigation shown in the CMS editor.
 * Used to switch between pages for editing.
 * 
 * @returns {void}
 * 
 * @example
 * renderPageNavigation(); // Renders tabs to #pageTabs
 */
function renderPageNavigation() {
  const pageTabsContainer = document.getElementById('pageTabs');
  if (!pageTabsContainer) return;

  const pages = App.config.pages || {};
  const currentPage = getCurrentPage();

  // Build tabs HTML
  const tabsHtml = Object.keys(pages).map(pageId => {
    const page = pages[pageId];
    const pageName = page.settings?.title || pageId;
    const isActive = pageId === currentPage ? 'active' : '';
    return `<button class="page-tab ${isActive}" data-page="${pageId}" onclick="App.navigateTo('${pageId}')">${pageName}</button>`;
  }).join('');

  if (typeof trustedTypes !== 'undefined' && trustedTypes.createPolicy) {
    const policy = trustedTypes.createPolicy('site-policy', { createHTML: (s) => s });
    pageTabsContainer.innerHTML = policy.createHTML(tabsHtml);
  } else {
    pageTabsContainer.innerHTML = tabsHtml;
  }
}

// Export to window for global access
window.renderPage = renderPage;
window.renderPageElement = renderPageElement;
window.renderPageNavigation = renderPageNavigation;
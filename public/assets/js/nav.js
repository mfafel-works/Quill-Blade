/**
 * =============================================================================
 * NAV.JS - Navigation Module
 * =============================================================================
 * 
 * Handles navigation rendering and interaction for the site.
 * Includes the navbar, nav links, and mobile menu functionality.
 * 
 * Functions:
 *   - applyNav() - Render navigation from config
 *   - setActiveNav() - Set active class on current page link
 *   - initMobileMenu() - Set up hamburger menu toggle
 *   - getNavLinkClass(href) - Get CSS class for nav link based on page
 * 
 * Dependencies: 
 *   - App.config (site configuration)
 *   - getCurrentPage() from router.js
 * Used by: index.js
 * 
 * =============================================================================
 */

/**
 * Apply navigation to the site
 * 
 * Reads navigation items from config and renders the navbar HTML.
 * Includes logo with optional image, hamburger menu for mobile,
 * and navigation links. Also initializes the mobile menu.
 * 
 * @returns {void}
 * 
 * @example
 * applyNav(); // Renders nav to #nav-container
 */
function applyNav() {
  if (!App.config?.nav?.items) return;
  
  const navContainer = document.getElementById('nav-container');
  if (!navContainer) return;

  // Build nav links from config
  const navItems = App.config.nav.items.map(item => {
    const isButton = item.class?.includes('button');
    // Convert href to hash format
    const href = item.href.includes('.html') ? `#${item.href.replace('.html', '')}` : `#${item.href}`;
    const navClass = getNavLinkClass(item.href);
    if (isButton) {
      return `<li><a href="${href}" class="button nav-signup">${item.label}</a></li>`;
    }
    return `<li><a href="${href}" class="${navClass}">${item.label}</a></li>`;
  }).join('');

  // Render navbar HTML with Trusted Types support
  const navHTML = `
    <nav class="navbar">
      <div class="logo-container">
        <a href="#index" class="logo">
          ${App.config.site.logoImage ? `<img src="${App.config.site.logoImage}" alt="${App.config.site.logoText}" class="nav-logo">` : ''}
          <span class="logo-text">${App.config.site.logoText || 'By Quill & Blade'}</span>
        </a>
      </div>
      <div class="hamburger menu-toggle" id="menu-toggle">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <ul class="nav-links" id="nav-links">
        ${navItems}
      </ul>
    </nav>
    <div class="mobile-nav-overlay" id="mobile-nav-overlay"></div>`;

  // Set HTML with Trusted Types support
  if (typeof trustedTypes !== 'undefined' && trustedTypes.createPolicy) {
    const policy = trustedTypes.createPolicy('site-policy', { createHTML: (s) => s });
    navContainer.innerHTML = policy.createHTML(navHTML);
  } else {
    navContainer.innerHTML = navHTML;
  }

  // Initialize mobile menu after rendering
  initMobileMenu();
}

/**
 * Set active navigation link
 * 
 * Highlights the navigation link for the current page by adding
 * the 'active' class. Called on initial load and on hash changes.
 * 
 * @returns {void}
 * 
 * @example
 * setActiveNav(); // Adds 'active' class to current page link
 */
function setActiveNav() {
  const currentPage = getCurrentPage();
  const navLinks = document.querySelectorAll('.nav-links a');
  
  navLinks.forEach(link => {
    const linkPage = link.getAttribute('href').replace('#', '').replace('.html', '');
    if (linkPage === currentPage) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

/**
 * Initialize mobile hamburger menu
 * 
 * Sets up click handlers for the hamburger menu toggle and
 * mobile nav overlay. Allows users to open/close the mobile menu.
 * 
 * @returns {void}
 * 
 * @example
 * initMobileMenu(); // Sets up menu toggle handlers
 */
function initMobileMenu() {
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  const overlay = document.getElementById('mobile-nav-overlay');

  if (!menuToggle || !navLinks) {
    console.warn('[Nav] Mobile menu elements missing!');
    return;
  }

  // Toggle menu on hamburger click
  menuToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    menuToggle.classList.toggle('active');
    navLinks.classList.toggle('active');
    if (overlay) overlay.classList.toggle('active');
  });

  // Close menu when clicking overlay
  if (overlay) {
    overlay.addEventListener('click', () => {
      menuToggle.classList.remove('active');
      navLinks.classList.remove('active');
      overlay.classList.remove('active');
    });
  }

  // Close menu when clicking a nav link
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      menuToggle.classList.remove('active');
      navLinks.classList.remove('active');
      if (overlay) overlay.classList.remove('active');
    });
  });
}

/**
 * Get CSS class for navigation link based on page
 * 
 * Maps page href to corresponding nav CSS class for styling.
 * 
 * @param {string} href - Page href (e.g., 'index', 'about', 'podcast')
 * @returns {string} CSS class for the nav link
 * 
 * @example
 * const navClass = getNavLinkClass('about'); // Returns 'nav-about'
 */
function getNavLinkClass(href) {
  const page = href.replace('.html', '');
  const map = {
    'index': 'nav-home',
    'about': 'nav-about',
    'research': 'nav-research',
    'podcast': 'nav-podcast',
    'books': 'nav-books',
    'contact': 'contact'
  };
  return map[page] || '';
}

// Export to window for global access
window.applyNav = applyNav;
window.setActiveNav = setActiveNav;
window.initMobileMenu = initMobileMenu;
window.getNavLinkClass = getNavLinkClass;
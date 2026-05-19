/**
 * app.js - SPA Router for By Quill & Blade
 * Loads config, handles hash routing, renders page elements
 */

// ============================================
// CONFIG LOADER
// ============================================

const App = {
  config: null,
  configPath: 'assets/data/config.json',

  async init() {
    this.showLoading(true);
    try {
      const response = await fetch(this.configPath);
      if (!response.ok) throw new Error('Config not found');
      this.config = await response.json();
      
      this.initRouter();
      this.applyNav();
      this.applySiteSettings();
      this.renderPage();
      this.applyFooterContent();
      this.setActiveNav();
      
      this.showLoading(false);
    } catch (e) {
      console.error('App: Failed to load config', e);
      this.showLoading(false);
    }
  },

// ============================================
// ROUTER
// ============================================

  initRouter() {
    window.addEventListener('hashchange', () => {
      this.scrollToTop();
      this.renderPage();
      this.setActiveNav();
    });
    if (!window.location.hash) {
      window.location.hash = '#index';
    }
  },

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  getCurrentPage() {
    const hash = window.location.hash.replace('#', '') || 'index';
    return hash;
  },

  navigateTo(page) {
    window.location.hash = '#' + page;
  },

  showLoading(show) {
    const loader = document.getElementById('loading-indicator');
    if (loader) {
      loader.style.display = show ? 'flex' : 'none';
    }
  },

// ============================================
// PAGE RENDERER
// ============================================

  renderPage() {
    const page = this.getCurrentPage();
    const pageData = this.config?.pages?.[page];
    
    if (!pageData) {
      this.render404();
      return;
    }

    const elements = pageData.elements || [];
    
    const topContainer = document.getElementById('page-elements-container-top');
    const middleContainer = document.getElementById('page-elements-container-middle');
    const bottomContainer = document.getElementById('page-elements-container-bottom');
    
    let topHtml = '', middleHtml = '', bottomHtml = '';
    
    elements.forEach((element, index) => {
      const html = Elements.renderElement(element);
      if (index < 2) {
        topHtml += html;
      } else if (index < 5) {
        middleHtml += html;
      } else {
        bottomHtml += html;
      }
    });
    
    if (topContainer) topContainer.innerHTML = topHtml;
    if (middleContainer) middleContainer.innerHTML = middleHtml;
    if (bottomContainer) bottomContainer.innerHTML = bottomHtml;
    
    this.renderPageNavigation();
    this.initFormHandlers();
    this.applyBackground();
  },

  render404() {
    document.getElementById('page-elements-container-top').innerHTML = 
      '<div class="content-section"><div class="card"><h1>Page Not Found</h1><p>The page you are looking for does not exist.</p></div></div>';
    document.getElementById('page-elements-container-middle').innerHTML = '';
    document.getElementById('page-elements-container-bottom').innerHTML = '';
  },

  renderPageNavigation() {
    const page = this.getCurrentPage();
    const pageData = this.config?.pages?.[page];
    if (!pageData) return;
    
    // Remove any existing page navigation first to prevent duplicates on back/forward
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
      // Get all children under this parent
      const children = Object.keys(this.config.pages)
        .filter(p => this.config.pages[p].settings?.parentPage === parentPage)
        .sort((a, b) => (this.config.pages[a].settings?.sortOrder || 1) - (this.config.pages[b].settings?.sortOrder || 1));
      
      // Include parent as page 1 in the sequence
      const sequence = [parentPage, ...children];
      const currentIndex = sequence.indexOf(page); // 0 = parent, 1 = first child, etc.
      
      if (sequence.length >= 1) {
        // pageNum: parent is 1, first child is 2, etc.
        const pageNum = currentIndex + 1;
        const totalPages = sequence.length;
        
        // Always show navigation when on child page
        hasNav = true;
        
        // prevPage: parent page is index 0, first child is index 1
        const prevPage = currentIndex > 0 ? sequence[currentIndex - 1] : null;
        const nextPage = currentIndex < sequence.length - 1 ? sequence[currentIndex + 1] : null;
        
        if (prevPage) {
          navHtml += `<a href="#${prevPage}" class="page-nav-prev">← Previous</a>`;
        }
        
        // Simple 3-page sliding window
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
          // If we have pages before the window, show page 1 + dropdown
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
            // Only page 1 is hidden (startPage === 1), just show it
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
    
    if (hasNav) {
      const bottom = document.getElementById('page-elements-container-bottom');
      if (bottom) {
        bottom.insertAdjacentHTML('beforebegin', navHtml);
      }
    }
  },

  applyBackground() {
    const page = this.getCurrentPage();
    const pageConfig = this.config?.pages?.[page];
    const siteConfig = this.config?.site || {};
    
    let bg = pageConfig?.settings?.background;
    
    if (!bg) {
      if (page === 'index' && siteConfig.homePageBg) {
        bg = siteConfig.homePageBg;
      } else if (page !== 'index' && siteConfig.otherPageBg) {
        bg = siteConfig.otherPageBg;
      } else {
        bg = siteConfig.defaultBg;
      }
    }
    
    if (bg) {
      if (window.innerWidth <= 500 && siteConfig.mobileBg) {
        bg = siteConfig.mobileBg;
      }
      document.body.style.backgroundImage = `url('${bg}')`;
      document.body.style.backgroundColor = '#f8ede4';
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'top center';
      document.body.style.backgroundRepeat = 'no-repeat';
      document.body.style.backgroundAttachment = 'scroll';
    } else {
      document.body.style.backgroundImage = '';
      document.body.style.backgroundColor = '#f8ede4';
      document.body.style.backgroundSize = '';
      document.body.style.backgroundPosition = '';
      document.body.style.backgroundRepeat = '';
      document.body.style.backgroundAttachment = '';
    }
  },

// ============================================
// NAVIGATION & FOOTER
// ============================================

  applyNav() {
    if (!this.config?.nav?.items) return;
    const navContainer = document.getElementById('nav-container');
    if (!navContainer) return;

    const navItems = this.config.nav.items.map(item => {
      const isButton = item.class?.includes('button');
      const href = item.href.includes('.html') ? `#${item.href.replace('.html', '')}` : `#${item.href}`;
      const navClass = this.getNavLinkClass(item.href);
      if (isButton) {
        return `<li><a href="${href}" class="button nav-signup">${item.label}</a></li>`;
      }
      return `<li><a href="${href}" class="${navClass}">${item.label}</a></li>`;
    }).join('');

    navContainer.innerHTML = `
      <nav class="navbar">
        <div class="logo-container">
          <a href="#index" class="logo">
            ${this.config.site.logoImage ? `<img src="${this.config.site.logoImage}" alt="${this.config.site.logoText}" class="nav-logo">` : ''}
            <span class="logo-text">${this.config.site.logoText || 'By Quill & Blade'}</span>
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

    this.initMobileMenu();
  },

  getNavLinkClass(href) {
    const page = href.replace('.html', '');
    const map = {
      'index': 'nav-home',
      'about': 'nav-about',
      'research': 'nav-research',
      'podcast': 'nav-podcast',
      'books': 'nav-books',
      'contact': 'nav-contact'
    };
    return map[page] || '';
  },

  initMobileMenu() {
    const menuToggle = document.getElementById('menu-toggle');
    const navLinks = document.getElementById('nav-links');
    const overlay = document.getElementById('mobile-nav-overlay');

    if (menuToggle && navLinks) {
      menuToggle.addEventListener('click', function(e) {
        e.preventDefault();
        navLinks.classList.toggle('active');
        overlay.classList.toggle('active');
        menuToggle.classList.toggle('menu-open');
      });

      overlay.addEventListener('click', function() {
        navLinks.classList.remove('active');
        overlay.classList.remove('active');
        menuToggle.classList.remove('menu-open');
      });

      // Close menu when clicking a nav link
      navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', function() {
          navLinks.classList.remove('active');
          overlay.classList.remove('active');
          menuToggle.classList.remove('menu-open');
        });
      });
    }
  },

  setActiveNav() {
    const currentPage = window.location.hash.replace('#', '') || 'index';

    // Remove active class from all nav links first
    document.querySelectorAll('.nav-links a').forEach(link => {
      link.classList.remove('active');
    });

    // Find and activate the matching link
    document.querySelectorAll('.nav-links a').forEach(link => {
      let href = link.getAttribute('href');
      if (href) {
        const linkPage = href.replace('#', '').replace('.html', '');
        if (linkPage === currentPage) {
          link.classList.add('active');
        }
      }
    });
  },

  applySiteSettings() {
    if (!this.config?.site) return;
    document.title = this.config.site.title + ' - By Quill & Blade';
  },

  applyFooterContent() {
    const footerContainer = document.getElementById('footer-container');
    if (!footerContainer) return;

    let socialIcons = '';
    const socialPlatforms = ['spotify', 'linkedin', 'instagram', 'discord', 'youtube'];
    socialPlatforms.forEach(platform => {
      const s = this.config?.footer?.social?.[platform];
      if (s?.enabled && s?.url) {
        socialIcons += `<a href="${s.url}" target="_blank" title="${s.url}" class="footer-social" data-platform="${platform}"><i class="fab fa-${platform}"></i></a>`;
      }
    });

    const copyright = this.config?.footer?.copyright || {};
    const footerName = this.config?.footer?.name || '';
    const copyrightText = copyright.text || '';
    const linkText = copyright.linkText || '';
    let linkUrl = copyright.linkUrl || '';
    
    // Auto-add https:// if missing from URL
    if (linkUrl && !linkUrl.match(/^https?:\/\//)) {
      linkUrl = 'https://' + linkUrl;
    }
    
    let copyrightHTML = copyrightText;
    if (linkText && linkUrl) {
      copyrightHTML += ` <a href="${linkUrl}">${linkText}</a>`;
    }

    let footerContent = '';
    if (footerName || copyrightHTML) {
      footerContent = '<div class="footer-main">';
      if (footerName) {
        footerContent += `<span class="footer-name">${footerName}</span>`;
      }
      if (copyrightHTML) {
        footerContent += `<span class="footer-copyright">${copyrightHTML}</span>`;
      }
      footerContent += '</div>';
    }

    footerContainer.innerHTML = `
      <footer>
        <div class="footer-icons">
          ${socialIcons}
        </div>
        ${footerContent}
      </footer>`;
  },

  // ============================================
  // FORM HANDLERS
  // ============================================
  initFormHandlers() {
    document.querySelectorAll('form[data-form]').forEach(form => {
      form.addEventListener('submit', (e) => this.handleFormSubmit(e));
    });
  },
  
  async handleFormSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const formType = form.dataset.form;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Sending...';
    submitBtn.disabled = true;
    
    let submitted = false;
    
    try {
      const result = await FormHandler.submit(formType, data);
      submitted = true;
      const successMsg = form.dataset.success || result.message || 'Thank you!';
      
      // Replace entire form container after successful submission
      // Use createElement + replaceWith instead of outerHTML for better compatibility
      const formContainer = form.closest('.full-form, .subscribe-form, .newsletter-form');
      if (formContainer) {
        const successDiv = document.createElement('div');
        successDiv.className = 'form-success';
        successDiv.style.cssText = 'text-align:center;padding:3rem 2rem;background:rgba(248,237,228,0.85);border-radius:8px;max-width:500px;margin:1rem auto;';
        successDiv.innerHTML = `
          <i class="fas fa-check-circle" style="font-size:3rem;color:#122560;margin-bottom:1rem;"></i>
          <p style="font-family:'Bona Nova',serif;font-size:1.5rem;color:#122560;">${successMsg}</p>
        `;
        formContainer.replaceWith(successDiv);
      } else {
        // Fallback: just hide the form
        form.style.display = 'none';
      }
    } catch (error) {
      console.error('Form submission error:', error);
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
      alert(error.message || 'There was an error. Please try again.');
    }
  }
};

// ============================================
// UTILITIES (outside App object)
// ============================================

/**
 * XSS Sanitization - Prevents script injection
 * Removes or escapes dangerous HTML/JS from user input
 */
function sanitize(str) {
  if (str === null || str === undefined) return '';
  str = String(str);
  // Escape HTML entities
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

// ============================================
// MAILERLITE FORMS
// ============================================

/* =============================================================================
 * FORM CONFIGURATION
 * =============================================================================
 * 
 * Worker endpoints and configuration:
 * - Subscribe form → POST to /api/subscribe → adds to MailerLite
 * - Contact form → POST to /api/contact → sends email via Resend
 * 
 * Security: Site-wide bot protection via Cloudflare (not form-level CAPTCHA)
 */

const API_ENDPOINTS = {
  contact: 'https://qbworker.marissa-fafel.workers.dev/api/contact',
  subscribe: 'https://qbworker.marissa-fafel.workers.dev/api/subscribe',
  newsletter: 'https://qbworker.marissa-fafel.workers.dev/api/subscribe'
};

/**
 * Form Submission Handler
 * Submits to Cloudflare Worker which handles:
 * - Server-side validation
 * - MailerLite API integration
 */
const FormHandler = {
  async submit(formType, data) {
    const endpoint = API_ENDPOINTS[formType] || API_ENDPOINTS.contact;
    const formData = { ...data };

    console.log('Submitting to:', endpoint);

    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded'
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: headers,
      body: new URLSearchParams(formData).toString()
    });

    const result = await response.json();
    console.log('Response:', result);

    if (!result.success) {
      throw new Error(result.message || 'Submission failed');
    }

return result;
  }
};

/**
 * Initialize Turnstile widgets (explicit rendering)
 * For dynamically rendered forms - script loaded in HTML via ?render=explicit
 */
const Turnstile = {
  init() {
    // Wait for Turnstile script to load
    const checkAndRender = () => {
      if (typeof turnstile === 'undefined') {
        // Script not loaded yet, try again in 100ms
        setTimeout(checkAndRender, 100);
        return;
      }
      
      const containers = document.querySelectorAll('.cf-turnstile');
      containers.forEach(container => {
        if (container.dataset.initialized) return;
        
        const form = container.closest('form');
        const sitekey = container.dataset.sitekey || TURNSTILE_SITE_KEY;
        
        turnstile.render(container, {
          sitekey: sitekey,
          theme: 'light',
          callback: (token) => {
            // Token generated - store in hidden input inside form
            if (form) {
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
          'error-callback': (errorCode) => {
            console.error('Turnstile error:', errorCode);
          },
          'expired-callback': () => {
            // Token expired - clear the hidden input
            if (form) {
              const hiddenInput = form.querySelector('input[name="cf-turnstile-response"]');
              if (hiddenInput) hiddenInput.value = '';
            }
          }
        });
        
        container.dataset.initialized = 'true';
      });
    };
    
    checkAndRender();
  }
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => App.init());
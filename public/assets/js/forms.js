// FormHandler is available via window.FormHandler (set by form-handler.js)

/**
 * =============================================================================
 * FORMS.JS - Form Rendering Module
 * =============================================================================
 * 
 * Contains form rendering functions for the site:
 * - Subscribe Banner - Newsletter signup with background
 * - Newsletter Form - Standalone newsletter signup
 * - Contact Form - Contact form with message field
 * 
 * Also contains form handling:
*   - initFormHandlers() - Set up submit listeners
 * - handleFormSubmit(e) - Process and submit form
 * 
 * Helper Methods:
 *   - getButtonStyles(props, defaultBg, defaultHover) - Generate button styles
 *   - formatText(text) - Format text with markdown-like syntax
 * 
 * Dependencies: 
 *   - form-handler.js (FormHandler)
 * 
 * Used by: 
 *   - elements.js (imports rendering functions)
 *   - index.js (imports handling functions)
 * 
 * =============================================================================
 */

/**
 * Format text with basic markdown-like syntax
 * 
 * Converts:
 * - **text** or __text__ → <strong>text</strong>
 * - *text* or _text_ → <em>text</em>
 * - \n → <br>
 * 
 * @param {string} text - Text to format
 * @returns {string} HTML-formatted text
 */
function formatText(text) {
  if (!text) return '';
  return text
    .replace(/\n/g, '<br>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/_([^_]+)_/g, '<em>$1</em>');
}

/**
 * Generate button styles from props
 * 
 * Creates inline CSS for button styling based on element properties.
 * Includes background, text color, border, and hover styles.
 * 
 * @param {Object} props - Element properties
 * @param {string} defaultBg - Default background color
 * @param {string} defaultHover - Default hover background color
 * @returns {Object} { buttonStyle, buttonHover } - Style strings
 */
function getButtonStyles(props, defaultBg = '#122560', defaultHover = '#5b0a14') {
  const bg = props.buttonColor || defaultBg;
  const color = props.buttonTextColor || '#ffffff';
  const hoverBg = props.buttonHoverColor || defaultHover;
  const hoverColor = props.buttonHoverTextColor || color;
  
  const buttonStyle = `background-color:${bg};color:${color};`;
  const buttonHover = ` onmouseover="this.style.backgroundColor='${hoverBg}';this.style.color='${hoverColor}'" onmouseout="this.style.backgroundColor='${bg}';this.style.color='${color}'"`;
  
  return { buttonStyle, buttonHover };
}

/**
 * Render Subscribe Banner element
 * 
 * A banner-style subscription form with title, description,
 * name and email inputs, and submit button.
 * 
 * @param {Object} props - Element properties
 * @returns {string} HTML string
 */
function renderSubscribeBanner(props) {
  const bgClass = props.showBackground === false ? 'hide-banner' : '';
  const { buttonStyle, buttonHover } = getButtonStyles(props);
  const titleStyle = props.titleColor ? `color: ${props.titleColor};` : '';
  const summaryStyle = props.summaryColor ? `color: ${props.summaryColor};` : '';
  const successMsg = props.successMessage || 'Thank you for subscribing!';

  return `
    <div class="subscribe-banner ${bgClass}">
      <div class="subscribe-row">
        <div class="subscribe-content">
          <h2 class="subscribe-title" style="${titleStyle}">${formatText(props.title || '')}</h2>
          <p class="subscribe-summary" style="${summaryStyle}">${formatText(props.summary || '')}</p>
        </div>
        <div class="subscribe-form">
          <form action="" data-form="subscribe" autocomplete="off" data-success="${successMsg}" onsubmit="return false;">
            <div class="subscribe-form-inputs">
              <br>
              <input type="text" name="name" placeholder="Name" class="subscribe-name" autocomplete="off">
              <input type="email" name="email" placeholder="Email" class="subscribe-email" required autocomplete="off">
            </div>
            <input type="hidden" name="form_type" value="subscribe">
            <input type="hidden" name="website" value="" autocomplete="off">
            <div class="cf-turnstile" data-sitekey="0x4AAAAAADIK_lPTl7aJ1ylS"></div>
            <button type="submit" class="btn subscribe-btn"${buttonStyle ? ' style="' + buttonStyle + '"' : ''}${buttonHover}>${formatText(props.buttonText) || 'Subscribe'}</button>
            <br>
          </form>
        </div>
      </div>
    </div>`;
}

/**
 * Render Newsletter Form element
 * 
 * A compact newsletter signup form with heading,
 * description, name/email inputs, and submit button.
 * 
 * @param {Object} props - Element properties
 * @returns {string} HTML string
 */
function renderNewsletterForm(props) {
  const headingStyle = props.headingColor ? `color: ${props.headingColor};` : '';
  const descStyle = props.subheadingColor ? `color: ${props.subheadingColor} !important; font-size: 24px;` : 'color: #2B1B12; font-size: 24px;';
  const successMsg = props.successMessage || 'Thank you for subscribing!';

  const { buttonStyle, buttonHover } = getButtonStyles(props, '#122560', '#5b0a14');

  return `
    <div class="full-form newsletter-compact">
      <div class="page-header compact">
        ${props.heading ? `<h1 class="white-shadow" style="${headingStyle}">${formatText(props.heading || '')}</h1>` : ''}
        <p style="${descStyle}">${formatText(props.description || '')}</p>
      </div>
      <div class="full-form-inner">
        <form action="" class="newsletter-form" data-form="newsletter" autocomplete="off" data-success="${successMsg}" onsubmit="return false;">
          <div class="form-row">
            <input type="text" name="name" placeholder="Name" required autocomplete="off">
            <input type="email" name="email" placeholder="Email" required autocomplete="off">
          </div>
          <div class="cf-turnstile" data-sitekey="0x4AAAAAADIK_lPTl7aJ1ylS"></div>
          <button type="submit" class="btn"${buttonStyle ? ' style="' + buttonStyle + '"' : ''}${buttonHover}>${formatText(props.buttonText) || 'Subscribe'}</button>
        </form>
      </div>
    </div>`;
}

/**
 * Render Contact Form element
 * 
 * A contact form with name, email, and message fields.
 * 
 * @param {Object} props - Element properties
 * @returns {string} HTML string
 */
function renderContactForm(props) {
  const { buttonStyle, buttonHover } = getButtonStyles(props, '#122560', '#5b0a14');
  const successMsg = props.successMessage || 'Thank you! Your message has been sent.';

  const inputBorderStyle = props.inputBorderColor ? `border-color: ${props.inputBorderColor};` : '';
  const inputBgStyle = props.inputBgColor === 'transparent' ? 'background-color: transparent;' : (props.inputBgColor ? `background-color: ${props.inputBgColor};` : '');
  const inputTextStyle = props.inputTextColor ? `color: ${props.inputTextColor};` : '';
  const inputStyle = [inputBorderStyle, inputBgStyle, inputTextStyle].filter(s => s).join(' ');

  return `
    <div class="full-form">
      <div class="full-form-inner">
        <form action="" class="newsletter-form" data-form="contact" autocomplete="off" data-success="${successMsg}" onsubmit="return false;">
          <input type="text" id="name" name="name" placeholder="Name" required autocomplete="off">
          <input type="email" id="email" name="email" placeholder="Email" required autocomplete="off">
          <textarea id="message" name="message" placeholder="Message" required autocomplete="off"></textarea>
          <div class="cf-turnstile" data-sitekey="0x4AAAAAADIK_lPTl7aJ1ylS"></div>
          <button type="submit" class="btn"${buttonStyle ? ' style="' + buttonStyle + '"' : ''}${buttonHover}>${props.buttonText || 'Send Message'}</button>
        </form>
      </div>
    </div>`;
}

// Form handling functions - must be defined BEFORE export
function initFormHandlers() {
  const forms = document.querySelectorAll('form[data-form]');
  
  forms.forEach((form) => {
    // Add submit handler to intercept Enter key and native form submissions
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleFormSubmit(e);
    });
    
    // Find the submit button and attach click handler
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.addEventListener('click', (e) => {
        e.preventDefault();
        handleFormSubmit(e);
      });
    }
  });
}

async function handleFormSubmit(e) {
  e.preventDefault();
  e.stopPropagation();
  
  const form = e.target.closest('form') || e.target;
  
  if (!form.isConnected) {
    console.warn('[Forms] Form not connected to DOM, ignoring submission');
    return;
  }
  
  const formType = form.dataset.form;
  
  const submitBtn = form.querySelector('button[type="submit"]');
  if (!submitBtn) return;
  
  // Check for Turnstile token before submitting
  const turnstileContainer = form.querySelector('.cf-turnstile');
  if (turnstileContainer) {
    const hasValidToken = window.Turnstile && window.Turnstile.hasToken(form);
    if (!hasValidToken) {
      submitBtn.textContent = 'Please complete the security check...';
      window.Turnstile.refreshForm(form);
      return;
    }
  }
  
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  
  const originalText = submitBtn.textContent;
  submitBtn.textContent = 'Sending...';
  submitBtn.disabled = true;
  
  try {
    const result = await window.FormHandler.submit(formType, data);
    const message = result.message || 'Thank you!';
    showFormMessage(form, message);
  } catch (error) {
    const message = error.message || 'There was an error. Please try again.';
    showFormMessage(form, message, true);
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
  }
}

function showFormMessage(form, message, isError = false) {
  const container = form.closest('.full-form, .subscribe-form, .newsletter-form');
  if (!container) {
    form.style.display = 'none';
    return;
  }
  
  const div = document.createElement('div');
  div.className = isError ? 'form-error' : 'form-success';
  div.style.cssText = 'text-align:center;padding:3rem 2rem;background:rgba(248,237,228,0.85);border-radius:8px;max-width:500px;margin:1rem auto;';
  
  const iconClass = isError ? 'fa-exclamation-circle' : 'fa-check-circle';
  const iconColor = isError ? '#5b0a14' : '#122560';
  const textColor = isError ? '#5b0a14' : '#122560';
  
  div.innerHTML = `<i class="fas ${iconClass}" style="font-size:3rem;color:${iconColor};margin-bottom:1rem;"></i><p style="font-family:'Bona Nova',serif;font-size:1.5rem;color:${textColor};">${message}</p>`;
  
  if (typeof trustedTypes !== 'undefined' && trustedTypes.createPolicy) {
    const policy = trustedTypes.createPolicy('site-policy', { createHTML: (s) => s });
    div.innerHTML = policy.createHTML(div.innerHTML);
  }
  
  container.replaceWith(div);
}

// If loaded as regular script, export to window for CMS/elements.js
if (typeof window !== 'undefined') {
  window.Forms = {
    formatText,
    getButtonStyles,
    renderSubscribeBanner,
    renderNewsletterForm,
    renderContactForm,
    initFormHandlers,
    handleFormSubmit
  };
}
/**
 * =============================================================================
 * ELEMENTS.JS - Element Rendering
 * =============================================================================
 * 
 * Renders all page elements for the Quill & Blade website.
 * Defines global Elements object with renderElement() method.
 * 
 * IMPORTANT: This file is loaded as a regular <script>, NOT as a module.
 * All form rendering functions are included inline.
 * 
 * =============================================================================
 */

const Elements = {
  formatText(text) {
    if (!text) return '';
    return text
      .replace(/\n/g, '<br>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_]+)__/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/_([^_]+)_/g, '<em>$1</em>');
  },

  renderElement(element) {
    if (element.type === 'centered-banner' || element.type === 'section-hero') {
      return this.renderCenteredBanner(element.props || element);
    } else if (element.type === 'split-visual-left') {
      return this.renderSplitVisualLeft(element.props || element);
    } else if (element.type === 'split-visual-right') {
      return this.renderSplitVisualRight(element.props || element);
    } else if (element.type === 'centered-text') {
      return this.renderCenteredText(element.props || element);
    } else if (element.type === 'centered-photo') {
      return this.renderCenteredPhoto(element.props || element);
    } else if (element.type === 'spacer') {
      const props = element.props || {};
      const height = props.height || 20;
      return `<div class="spacer-element" style="height: ${height}px;"></div>`;
    } else if (element.type === 'divider') {
      const props = element.props || {};
      const color = props.color || '#E1CFBF';
      const width = props.width || 50;
      const style = props.style || 'solid';
      return `<hr class="divider-element" style="border: none; border-top: 1px ${style} ${color}; width: ${width}%; max-width: 100%; margin: 10px auto;">`;
    } else if (element.type === 'responsive-image') {
      return this.renderResponsiveImage(element.props || element);
    } else if (element.type === 'card-grid') {
      return this.renderCardGrid(element.props || element);
    } else if (element.type === 'timeline') {
      return this.renderTimeline(element.props || element);
    } else if (element.type === 'progress-tracker' || element.type === 'progress-bar') {
      return this.renderProgressTracker(element.props || element);
    } else if (element.type === 'subscribe-banner' || element.type === 'subscribe-section') {
      return typeof window.Forms !== 'undefined' ? window.Forms.renderSubscribeBanner(element.props || element) : '';
    } else if (element.type === 'newsletter-form') {
      return typeof window.Forms !== 'undefined' ? window.Forms.renderNewsletterForm(element.props || element) : '';
    } else if (element.type === 'contact-form') {
      return typeof window.Forms !== 'undefined' ? window.Forms.renderContactForm(element.props || element) : '';
    } else if (element.type === 'mailerlite-embed') {
      return this.renderMailerLiteEmbed(element.props || element);
    }
    return '';
  },

getButtonStyles(props, defaultBg = '#5b0a14', defaultHover = '#122560') {
    let buttonStyle = '';
    let buttonHover = '';
    if (props.buttonColor || props.buttonTextColor || props.buttonHoverColor) {
      const bgColor = props.buttonColor === 'transparent' ? 'transparent' : (props.buttonColor === 'transparent-blue' ? 'transparent' : (props.buttonColor || defaultBg));
      const borderColor = props.buttonColor === 'transparent' ? defaultBg : (props.buttonColor === 'transparent-blue' ? '#122560' : 'none');
      const textColor = props.buttonTextColor || '#ffffff';
      buttonStyle = `background: ${bgColor} !important; border: 2px solid ${borderColor} !important; color: ${textColor} !important;`;
      
      if (props.buttonHoverColor || props.buttonHoverTextColor) {
        const hoverBg = props.buttonHoverColor === 'transparent' ? 'transparent' : (props.buttonHoverColor === 'transparent-blue' ? 'transparent' : (props.buttonHoverColor || defaultHover));
        const hoverBorder = props.buttonHoverColor === 'transparent' ? defaultBg : (props.buttonHoverColor === 'transparent-blue' ? '#122560' : 'none');
        const hoverText = props.buttonHoverTextColor || '#ffffff';
        buttonHover = ` onmouseover="this.style.setProperty('background','${hoverBg}','important');this.style.setProperty('border-color','${hoverBorder}','important');this.style.setProperty('color','${hoverText}','important')" onmouseout="this.style.setProperty('background','${bgColor}','important');this.style.setProperty('border-color','${borderColor}','important');this.style.setProperty('color','${textColor}','important')"`;
      }
    }
    return { buttonStyle, buttonHover };
  },

  renderCenteredBanner(props) {
    const headingStyle = props.headingColor ? `color: ${props.headingColor};` : '';
    const subheadingStyle = props.subheadingColor ? `font-size: 28px; color: ${props.subheadingColor} !important;` : 'font-size: 28px;';
    const hasSubheading = props.subheading && props.subheading.trim();
    const hasCTA = props.ctaText && props.ctaText.trim();
    const bannerClass = hasCTA ? 'centered-banner' : 'centered-banner centered-banner-compact';
    
    const { buttonStyle, buttonHover } = this.getButtonStyles(props);
    
    if (hasSubheading || hasCTA) {
      return `
        <div class="${bannerClass}">
          <h1 style="${headingStyle}">${this.formatText(props.heading || '')}</h1>
          ${hasSubheading ? `<p class="hero-p" style="${subheadingStyle}">${this.formatText(props.subheading || '')}</p>` : ''}
          ${hasCTA ? `<a href="${props.ctaLink || '#'}" class="btn btn-red"${buttonStyle ? ' style="' + buttonStyle + '"' : ''}${buttonHover}>${this.formatText(props.ctaText)}</a>` : ''}
        </div>`;
    } else {
      return `
        <div class="${bannerClass}">
          <h1 style="${headingStyle}; font-size: 65px;">${this.formatText(props.heading || '')}</h1>
        </div>`;
    }
  },

  renderSplitVisualLeft(props) {
    const bgClass = props.showBackground === false ? 'hide-banner' : '';
    const mediaHtml = props.showBanner ? '' : (props.image ? `<img src="${props.image}" alt="Visual">` : '');
    
    const { buttonStyle, buttonHover } = this.getButtonStyles(props);
    const titleStyle = props.titleColor ? `color: ${props.titleColor};` : '';
    const descStyle = props.descriptionColor ? `color: ${props.descriptionColor};` : '';
    
    return `
      <div class="split-visual-left ${bgClass}">
        <div class="row">
          <div class="visual">${mediaHtml}</div>
          <div class="content">
            <div class="label">${this.formatText(props.label || '')}</div>
            <h2 class="title" style="${titleStyle}">${this.formatText(props.title || '')}</h2>
            <p class="description" style="${descStyle}">${this.formatText(props.description || '')}</p>
            ${props.buttonText ? `<a href="${props.buttonLink || '#'}" class="btn"${buttonStyle ? ' style="' + buttonStyle + '"' : ''}${buttonHover}>${this.formatText(props.buttonText)}</a>` : ''}
          </div>
        </div>
      </div>`;
  },

  renderSplitVisualRight(props) {
    const bgClass = props.showBackground === false ? 'hide-banner' : '';
    const mediaHtml = props.showBanner ? '' : (props.image ? `<img src="${props.image}" alt="Visual">` : '');
    
    const { buttonStyle, buttonHover } = this.getButtonStyles(props);
    const titleStyle = props.titleColor ? `color: ${props.titleColor};` : '';
    const descStyle = props.descriptionColor ? `color: ${props.descriptionColor};` : '';
    
    return `
      <div class="split-visual-right ${bgClass}">
        <div class="row">
          <div class="content">
            <div class="label">${this.formatText(props.label || '')}</div>
            <h2 class="title" style="${titleStyle}">${this.formatText(props.title || '')}</h2>
            <p class="description" style="${descStyle}">${this.formatText(props.description || '')}</p>
            ${props.buttonText ? `<a href="${props.buttonLink || '#'}" class="btn"${buttonStyle ? ' style="' + buttonStyle + '"' : ''}${buttonHover}>${this.formatText(props.buttonText)}</a>` : ''}
          </div>
          <div class="visual">${mediaHtml}</div>
        </div>
      </div>`;
  },

  renderCenteredText(props) {
    const textStyle = props.textColor ? `color: ${props.textColor};` : '';
    const sigStyle = props.signatureColor ? `color: ${props.signatureColor};` : '';
    const contentAlign = props.textAlign ? props.textAlign : 'center';
    const signatureAlign = props.signatureAlign || 'center';
    return `
      <div class="content-section">
        <div class="card" style="${textStyle}">
          <p style="text-align: ${contentAlign}; ${textStyle}">${this.formatText(props.content || '')}</p>
        </div>
        ${props.signature ? `<div class="content-section" style="margin-top: -1rem;"><p class="signature" style="text-align: ${signatureAlign}; ${sigStyle}">${this.formatText(props.signature)}</p></div>` : ''}
      </div>`;
  },

  renderCenteredPhoto(props) {
    return `
      <div class="centered-photo">
        <img src="${props.image || ''}" alt="${props.altText || ''}" style="display: block; max-width: 333px; margin: -1rem auto;">
      </div>`;
  },

  renderResponsiveImage(props) {
    return `
      <div class="responsive-image-container">
        <img src="${props.image || ''}" alt="${props.altText || ''}" class="responsive-image-img">
      </div>`;
  },

  renderCardGrid(props) {
    const cards = props.cards || [];
    const alignClass = props.textAlign ? `centered-text-align-${props.textAlign}` : '';
    const globalTitleColor = props.titleColor || '';
    const globalDescColor = props.descriptionColor || '';
    return `
      <div class="content-section ${alignClass}">
        <div class="card-grid ${alignClass}">
          ${cards.map(card => {
            const hasMedia = card.mediaUrl && card.mediaUrl.trim();
            const hasImage = card.image && card.image.trim();
            
            let mediaEmbed = '';
            if (hasMedia) {
              const embedData = this.getMediaEmbed(card.mediaUrl);
              if (embedData) {
                mediaEmbed = `<div class="card-media-embed">${embedData.html}</div>`;
              }
            }
            
            let imageHtml = '';
            if (!hasMedia && hasImage) {
              imageHtml = `<img src="${card.image}" alt="${card.title || ''}" style="width: 100%; max-height: 200px; object-fit: cover; margin-bottom: 12px;">`;
            }
            
            // Use global color if set, otherwise fall back to card-specific color
            const titleStyle = globalTitleColor || card.titleColor ? `color: ${globalTitleColor || card.titleColor};` : '';
            const descStyle = globalDescColor || card.descriptionColor ? `color: ${globalDescColor || card.descriptionColor};` : '';
            
            return `
              <div class="card ${hasMedia ? 'card-with-media' : ''}">
                ${mediaEmbed}
                ${imageHtml}
                <h3 style="${titleStyle}">${this.formatText(card.title || '')}</h3>
                <p style="${descStyle}">${this.formatText(card.description || '')}</p>
              </div>
            `;
          }).join('')}
        </div>
      </div>`;
  },

  renderTimeline(props) {
    const events = props.events || [];
    const headingStyle = props.headingColor ? `color: ${props.headingColor};` : '';
    const summaryStyle = props.summaryColor ? `color: ${props.summaryColor};` : '';
    return `
      <div class="timeline-section">
        <div class="page-header">
          <h1 class="white-shadow" style="${headingStyle}">${this.formatText(props.heading || 'Historical Timeline')}</h1>
          <br>
          <p style="font-size: 28px; ${summaryStyle}">${this.formatText(props.summary || '')}</p>
        </div>
        <div class="timeline-container">
          <div class="timeline-line"></div>
          <div class="timeline-events">
            ${events.map((ev, index) => `
              <a href="${ev.link || '#'}" class="timeline-item">
                <div class="timeline-year">${this.formatText(ev.year || '')}</div>
                <div class="timeline-dot"></div>
                <div class="timeline-label">${this.formatText(ev.label || '')}</div>
              </a>
            `).join('')}
          </div>
        </div>
      </div>`;
  },

  renderProgressTracker(props) {
    const pct = props.percentage || 0;
    const headingStyle = props.headingColor ? `color: ${props.headingColor};` : '';
    const summaryStyle = props.summaryColor ? `color: ${props.summaryColor};` : '';
    return `
      <div class="progress-container">
        <div class="page-header">
          <h1 class="white-shadow" style="${headingStyle}">${this.formatText(props.heading || 'Book Progress')}</h1>
          <br>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${pct}%;"></div>
            <span class="progress-text">${pct}%</span>
          </div>
          <br>
          <p class="progress-summary" style="${summaryStyle}">${this.formatText(props.summary || '')}</p>
        </div>
      </div>`;
  },

  extractYouTubeId(url) {
    if (!url) return null;
    try {
      const urlObj = new URL(url);
      if (urlObj.hostname.includes('youtube') || urlObj.hostname.includes('youtu.be')) {
        if (urlObj.pathname === '/embed/' || urlObj.pathname.startsWith('/v/')) {
          return urlObj.pathname.split('/').pop();
        }
        const v = urlObj.searchParams.get('v');
        if (v) return v;
        if (urlObj.hostname === 'youtu.be') {
          return urlObj.pathname.slice(1);
        }
      }
    } catch (e) {
      const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      if (match) return match[1];
    }
    return null;
  },

  extractVimeoId(url) {
    if (!url) return null;
    try {
      const urlObj = new URL(url);
      if (urlObj.hostname.includes('vimeo')) {
        return urlObj.pathname.slice(1);
      }
    } catch (e) {
      const match = url.match(/vimeo\.com\/(\d+)/);
      if (match) return match[1];
    }
    return null;
  },

  getMediaEmbed(url) {
    if (!url) return null;
    
    const youtubeId = this.extractYouTubeId(url);
    if (youtubeId) {
      return {
        type: 'youtube',
        html: `<iframe width="100%" height="169" src="https://www.youtube.com/embed/${youtubeId}" frameborder="0" allowfullscreen></iframe>`
      };
    }
    
    const vimeoId = this.extractVimeoId(url);
    if (vimeoId) {
      return {
        type: 'vimeo',
        html: `<iframe width="100%" height="169" src="https://player.vimeo.com/video/${vimeoId}" frameborder="0" allowfullscreen></iframe>`
      };
    }
    
    if (url.includes('soundcloud.com')) {
      return {
        type: 'soundcloud',
        html: `<iframe width="100%" height="169" src="https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%235b0a14&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true" frameborder="0"></iframe>`
      };
    }
    
    if (url.match(/\.(mp4|webm|ogg)$/i)) {
      return {
        type: 'video',
        html: `<video width="100%" height="169" controls><source src="${url}"></video>`
      };
    }
    
    return null;
  },

  renderMailerLiteEmbed(props) {
    const rawCode = props.embedCode || '';
    const sanitizedCode = this.sanitizeEmbedCode(rawCode);
    return `
      <div class="mailerlite-embed">
        ${sanitizedCode}
      </div>`;
  },

  sanitizeEmbedCode(code) {
    if (!code) return '';
    let sanitized = code;
    sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    sanitized = sanitized.replace(/\s+on\w+\s*=\s*["'][^"']*["']/gi, '');
    sanitized = sanitized.replace(/\s+on\w+\s*=\s*[^\s>]+/gi, '');
    sanitized = sanitized.replace(/javascript:/gi, '');
    sanitized = sanitized.replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '');
    sanitized = sanitized.replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '');
    sanitized = sanitized.replace(/<embed\b[^>]*>/gi, '');
    return sanitized;
  }
};

// Make Elements available globally
window.Elements = Elements;
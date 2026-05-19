/**
 * =============================================================================
 * EDITOR.JS - CMSEditor Class Module
 * =============================================================================
 * 
 * This module contains the CMSEditor class which handles the core CMS editing
 * functionality including page management, element manipulation, property
 * editing, undo/redo history, and JSON configuration management.
 * 
 * Dependencies:
 *   - auth.js (CMS object)
 *   - config.js (DEFAULT_CONFIG, getCurrentPage)
 *   - elements.js (Elements.renderElement)
 * 
 * Imports:
 *   - DEFAULT_CONFIG from config.js
 *   - getCurrentPage from config.js
 * 
 * Public API (CMSEditor instance methods):
 *   - init() - Initialize the editor
 *   - loadImages() - Load images from images.json
 *   - loadConfig() - Load configuration from config.json
 *   - bindTabs() - Bind tab click handlers
 *   - bindElements() - Bind element drag/click handlers
 *   - setupKeyboard() - Set up keyboard shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+S)
 *   - renderPageTabs() - Render page tabs in the editor
 *   - selectPage(page) - Select and load a specific page
 *   - renderCanvas() - Render the canvas with page elements
 *   - addElement(type) - Add a new element to the current page
 *   - selectElement(id) - Select an element for editing
 *   - updateProp(id, prop, value) - Update element property
 *   - deleteElement(id) - Delete an element
 *   - moveElement(index, direction) - Move element up/down
 *   - addPage() - Add a new page
 *   - deletePage(slug) - Delete a page
 *   - saveToState() - Save current state to history
 *   - undo() - Undo last change
 *   - redo() - Redo last undone change
 *   - download() - Download config.json
 *   - reload() - Reload config from server
 * 
 * =============================================================================
 */

// Import DEFAULT_CONFIG and getCurrentPage from config.js
import { DEFAULT_CONFIG, getCurrentPage } from './config.js';

/**
 * CMSEditor Class
 * 
 * Main editor class that manages all CMS editing functionality. Handles:
 * - Page creation, selection, and deletion
 * - Element addition, editing, moving, and deletion
 * - Property panel rendering and updates
 * - Undo/redo history tracking
 * - JSON editing and download
 * - Images library management
 * 
 * @example
 * const editor = new CMSEditor();
 * editor.init();
 */
class CMSEditor {
  /**
   * Create a new CMSEditor instance
   * 
   * Initializes the editor with default state, empty images array,
   * no current page selected, and history stacks for undo/redo.
   */
  constructor() {
    /**
     * Current site configuration (loaded from config.json or DEFAULT_CONFIG)
     * @type {Object}
     */
    this.config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    
    /**
     * Array of available images for the site
     * @type {Array}
     */
    this.images = [];
    
    /**
     * Currently selected page slug
     * @type {string|null}
     */
    this.currentPage = null;
    
    /**
     * Currently selected element ID
     * @type {string|null}
     */
    this.selectedElement = null;
    
    /**
     * History stack for undo functionality
     * @type {Array}
     */
    this.history = [];
    
    /**
     * History stack for redo functionality
     * @type {Array}
     */
    this.redoStack = [];
    
    /**
     * Maximum number of history states to keep
     * @type {number}
     */
    this.maxHistory = 50;
  }

  /**
   * Initialize the editor
   * 
   * Sets up tabs, binds element handlers, loads images and config,
   * then renders all UI components. Called automatically on page load.
   * 
   * @async
   * @returns {Promise<void>}
   * 
   * @example
   * const editor = new CMSEditor();
   * await editor.init();
   */
  async init() {
    // Bind tab switching handlers
    this.bindTabs();
    
    // Bind element drag-and-drop handlers
    this.bindElements();
    
    // Hide preview/elements buttons initially (welcome tab is default)
    document.querySelectorAll('.preview-only').forEach(btn => btn.classList.remove('visible'));
    document.querySelectorAll('.tablet-toggle.pages-only').forEach(btn => btn.classList.remove('visible'));
    
    // Load images and config
    await this.loadImages();
    await this.loadConfig();
    
    // Render all UI components
    this.renderPageTabs();
    this.renderNavItems();
    this.renderFooter();
    this.renderSettings();
    this.renderImages();
    this.renderJson();
    this.renderImagesJson();
    
    // Set up keyboard shortcuts
    this.setupKeyboard();
    
    // Update status indicator
    this.setStatus('Ready');
  }

  /**
   * Load images from images.json
   * 
   * Attempts to fetch images.json from the assets/data directory.
   * Falls back to empty array if file not found. Stores loaded
   * images in this.images for use in element property selectors.
   * 
   * @async
   * @returns {Promise<void>}
   * 
   * @example
   * await editor.loadImages();
   * console.log(editor.images); // [{ value: 'assets/images/photo.jpg' }, ...]
   */
  async loadImages() {
    try {
      const res = await fetch('../assets/data/images.json');
      if (!res.ok) {
        console.warn('images.json not found, using empty list');
        this.images = [];
        return;
      }
      const data = await res.json();
      this.images = data.images || [];
      console.log('Loaded', this.images.length, 'images');
    } catch (e) {
      console.warn('Could not load images.json:', e.message);
      this.images = [];
    }
  }

  /**
   * Load configuration from config.json
   * 
   * Attempts to fetch config.json from the assets/data directory.
   * Falls back to DEFAULT_CONFIG if file not found. Stores loaded
   * config in this.config for use throughout the editor.
   * 
   * @async
   * @returns {Promise<void>}
   * 
   * @example
   * await editor.loadConfig();
   * console.log(editor.config.site.title); // "My Website"
   */
  async loadConfig() {
    try {
      const res = await fetch('../assets/data/config.json');
      this.config = await res.json();
      this.setStatus('Loaded from server');
    } catch (e) {
      this.config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
      this.setStatus('Using defaults');
    }
  }

  /**
   * Bind click handlers for main navigation tabs
   * 
   * Sets up click listeners for all .main-tab elements that switch
   * between editor panels (pages, nav, footer, images, json, settings).
   * Also handles showing/hiding preview buttons and element toggle
   * based on the active tab.
   * 
   * @returns {void}
   * 
   * @example
   * editor.bindTabs();
   * // Clicking a tab now switches the visible panel
   */
  bindTabs() {
    document.querySelectorAll('.main-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        // Remove active class from all tabs and panels
        document.querySelectorAll('.main-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        // Activate clicked tab
        tab.classList.add('active');
        
        // Show target panel
        const targetPanel = document.getElementById(tab.dataset.tab + '-panel');
        targetPanel.classList.add('active');
        
        // Show/hide preview button based on current tab
        const previewBtns = document.querySelectorAll('.preview-only');
        if (tab.dataset.tab === 'pages') {
          previewBtns.forEach(btn => btn.classList.add('visible'));
        } else {
          previewBtns.forEach(btn => btn.classList.remove('visible'));
        }
        
        // Elements toggle shown via CSS media query + visible class
        const elementToggle = document.querySelectorAll('.tablet-toggle.pages-only');
        if (tab.dataset.tab === 'pages') {
          elementToggle.forEach(btn => btn.classList.add('visible'));
        } else {
          elementToggle.forEach(btn => btn.classList.remove('visible'));
          closeAllPanels();
        }
        
        // Render content for specific tabs
        if (tab.dataset.tab === 'nav') {
          this.renderNavPreview();
        }
        if (tab.dataset.tab === 'json') {
          this.renderJson();
          this.renderImagesJson();
        }
      });
    });
  }

  /**
   * Bind handlers for element drag-and-drop
   * 
   * Sets up drag handlers on element items in the left panel and
   * drop handlers on the canvas area. Also binds color swatch
   * click handlers for quick property selection.
   * 
   * @returns {void}
   * 
   * @example
   * editor.bindElements();
   * // Elements can now be dragged to the canvas
   */
  bindElements() {
    // Make element items draggable
    document.querySelectorAll('.element-item').forEach(el => {
      el.draggable = true;
      
      // Click to add element directly
      el.addEventListener('click', () => this.addElement(el.dataset.type));
      
      // Drag start
      el.addEventListener('dragstart', e => {
        el.classList.add('dragging');
        e.dataTransfer.setData('text/plain', el.dataset.type);
        e.dataTransfer.effectAllowed = 'copy';
      });
      
      // Drag end
      el.addEventListener('dragend', () => {
        el.classList.remove('dragging');
      });
    });

    // Canvas drop zone handlers
    const canvas = document.getElementById('canvas');
    canvas.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      canvas.classList.add('drag-over');
    });
    canvas.addEventListener('dragleave', () => {
      canvas.classList.remove('drag-over');
    });
    canvas.addEventListener('drop', e => {
      e.preventDefault();
      canvas.classList.remove('drag-over');
      const type = e.dataTransfer.getData('text/plain');
      if (type) {
        this.addElement(type);
      }
    });

    // Color swatch click handlers
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('color-swatch')) {
        const el = e.target;
        const elementId = el.dataset.el;
        const prop = el.dataset.prop;
        const color = el.dataset.color;
        
        // Handle special transparent values
        if (color === 'transparent' || color === 'transparent-blue') {
          // Handle timeline color swatches
          if (el.dataset.timelineProp) {
            this.updateTimelineProp(el.dataset.timelineProp, color);
            return;
          }
          // Handle card grid color swatches
          if (prop && (prop === 'titleColor' || prop === 'descriptionColor') && !elementId) {
            const colorInput = document.getElementById(prop === 'titleColor' ? 'cardTitleColor' : 'cardDescColor');
            if (colorInput) {
              colorInput.value = color;
              colorInput.dispatchEvent(new Event('input'));
            }
            return;
          }
          // Handle regular element color swatches
          if (elementId && prop) {
            this.updateProp(elementId, prop, color);
          }
          return;
        }
        
        // Handle timeline color swatches
        if (el.dataset.timelineProp) {
          const parent = el.closest('.form-group');
          const input = parent ? parent.querySelector('input[type="color"]') : null;
          if (input) {
            input.value = color;
            input.dispatchEvent(new Event('input'));
          }
          return;
        }

        // Handle card grid color swatches
        if (prop && (prop === 'titleColor' || prop === 'descriptionColor') && !elementId) {
          const colorInput = document.getElementById(prop === 'titleColor' ? 'cardTitleColor' : 'cardDescColor');
          if (colorInput) {
            colorInput.value = color;
            colorInput.dispatchEvent(new Event('input'));
          }
          return;
        }
        
        // Handle regular element color swatches
        if (elementId && prop && color) {
          const parent = el.closest('.color-input-wrap');
          const input = parent ? parent.querySelector('input[type="color"]') : null;
          if (input) {
            input.value = color;
            input.dispatchEvent(new Event('input'));
          }
        }
      }
    });
  }

  /**
   * Set up keyboard shortcuts
   * 
   * Registers global keyboard event listeners for:
   * - Ctrl+Z: Undo last change
   * - Ctrl+Y: Redo last undone change
   * - Ctrl+S: Download config.json
   * 
   * @returns {void}
   * 
   * @example
   * editor.setupKeyboard();
   * // Now Ctrl+Z undoes, Ctrl+Y redoes, Ctrl+S downloads
   */
  setupKeyboard() {
    document.addEventListener('keydown', e => {
      if (e.ctrlKey && e.key === 'z') { e.preventDefault(); this.undo(); }
      if (e.ctrlKey && e.key === 'y') { e.preventDefault(); this.redo(); }
      if (e.ctrlKey && e.key === 's') { e.preventDefault(); this.download(); }
    });
  }

  /**
   * Get image options HTML for select dropdowns
   * 
   * Generates HTML options for image selection dropdowns,
   * including a "None" option at the start.
   * 
   * @returns {string} HTML string of <option> elements
   * 
   * @example
   * const options = editor.getImageOptions();
   * // Returns: '<option value="">-- None --</option><option value="assets/images/...">...</option>'
   */
  getImageOptions() {
    const opts = '<option value="">-- None --</option>';
    return opts + this.images.map(img => 
      `<option value="${img.value}">${img.value.split('/').pop()}</option>`
    ).join('');
  }

  /**
   * Get page options HTML for select dropdowns
   * 
   * Generates HTML options for page selection dropdowns
   * using all available page keys from the config.
   * 
   * @returns {string} HTML string of <option> elements
   * 
   * @example
   * const options = editor.getPageOptions();
   * // Returns: '<option value="index">index</option><option value="about">about</option>'
   */
  getPageOptions() {
    const pages = Object.keys(this.config.pages);
    return pages.map(p => `<option value="${p}">${p}</option>`).join('');
  }

  /**
   * Convert text to URL-friendly slug
   * 
   * Converts a string to a lowercase hyphenated slug format,
   * suitable for use as page identifiers.
   * 
   * @param {string} text - Text to convert
   * @returns {string} Slugified text
   * 
   * @example
   * editor.slugify('My New Page'); // Returns: 'my-new-page'
   */
  slugify(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  /**
   * Extract video embed src from URL
   * 
   * Parses a YouTube or Vimeo URL and returns the appropriate
   * embed URL for iframe embedding. Returns empty string for
   * unrecognized URLs.
   * 
   * @param {string} url - Video URL (YouTube or Vimeo)
   * @returns {string} Embed URL or empty string
   * 
   * @example
   * editor.getMediaEmbedSrc('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
   * // Returns: 'https://www.youtube.com/embed/dQw4w9WgXcQ'
   */
  getMediaEmbedSrc(url) {
    if (!url) return '';
    
    // YouTube: Handle youtube.com/watch?v= and youtu.be/ formats
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (ytMatch) {
      return `https://www.youtube.com/embed/${ytMatch[1]}`;
    }
    
    // Vimeo
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }
    
    return '';
  }

  /**
   * Render page tabs in the editor sidebar
   * 
   * Displays all pages as clickable tabs, organized by top-level
   * pages and child pages (indented). Includes delete buttons
   * and an "Add Page" button.
   * 
   * @returns {void}
   * 
   * @example
   * editor.renderPageTabs();
   * // Renders all pages as tabs in the #pageTabs container
   */
  renderPageTabs() {
    const container = document.getElementById('pageTabs');
    const allPages = Object.keys(this.config.pages);
    
    // Get order and labels from navigation items
    const navData = {};
    this.config.nav.items.forEach((item, i) => {
      const slug = item.href.replace('.html', '');
      navData[slug] = { order: i, label: item.label };
    });
    
    // Categorize pages: top-level vs child pages
    const topLevelPages = allPages.filter(p => !this.config.pages[p].settings.parentPage).sort((a, b) => {
      const orderA = navData[a] !== undefined ? navData[a].order : 999;
      const orderB = navData[b] !== undefined ? navData[b].order : 999;
      return orderA - orderB;
    });
    
    const childPages = allPages.filter(p => this.config.pages[p].settings.parentPage).sort((a, b) => {
      const parentA = this.config.pages[a].settings.parentPage;
      const parentB = this.config.pages[b].settings.parentPage;
      const orderA = this.config.pages[a].settings.sortOrder || 1;
      const orderB = this.config.pages[b].settings.sortOrder || 1;
      if (parentA === parentB) return orderA - orderB;
      return 0;
    });
    
    // Group child pages by parent
    const childPagesByParent = {};
    childPages.forEach(p => {
      const parent = this.config.pages[p].settings.parentPage;
      if (!childPagesByParent[parent]) childPagesByParent[parent] = [];
      childPagesByParent[parent].push(p);
    });
    
    // Render top-level pages with children indented
    let html = topLevelPages.map(p => {
      const navLabel = navData[p] ? navData[p].label : p;
      const children = childPagesByParent[p] || [];
      
      let pageHtml = `
        <button class="page-tab ${p === this.currentPage ? 'active' : ''}" data-page="${p}" onclick="editor.selectPage('${p}')">
          ${navLabel}
          <span class="delete-page" onclick="event.stopPropagation(); editor.deletePage('${p}')">×</span>
        </button>
      `;
      
      // Add child pages indented
      children.forEach(child => {
        const childLabel = child.split('/')[1] || child;
        pageHtml += `
          <button class="page-tab page-tab-child ${child === this.currentPage ? 'active' : ''}" data-page="${child}" onclick="editor.selectPage('${child}')">
            ↳ ${childLabel}
            <span class="delete-page" onclick="event.stopPropagation(); editor.deletePage('${child}')">×</span>
          </button>
        `;
      });
      
      return pageHtml;
    }).join('');
    
    container.innerHTML = html + `
      <button class="cms-btn cms-btn-primary" onclick="editor.showAddPageModal()" style="margin-left: 10px;">+ Add Page</button>
    `;

    // Auto-select first page if none selected
    if (!this.currentPage && topLevelPages.length > 0) {
      this.selectPage(topLevelPages[0]);
    }
  }

  /**
   * Select and load a specific page
   * 
   * Sets the current page, clears element selection, and re-renders
   * the page tabs and canvas to display the selected page's content.
   * 
   * @param {string} page - Page slug to select
   * @returns {void}
   * 
   * @example
   * editor.selectPage('about');
   * // Now editing the 'about' page
   */
  selectPage(page) {
    this.currentPage = page;
    this.selectedElement = null;
    this.renderPageTabs();
    this.renderCanvas();
  }

  /**
   * Render the canvas with page elements
   * 
   * Displays the current page's settings (parent page, sort order,
   * background) and all elements as editable cards. Each element
   * can be selected, moved up/down, or deleted.
   * 
   * @returns {void}
   * 
   * @example
   * editor.renderCanvas();
   * // Canvas shows current page's elements
   */
  renderCanvas() {
    const canvas = document.getElementById('canvas');
    
    // Handle no page selected
    if (!this.currentPage || !this.config.pages[this.currentPage]) {
      canvas.innerHTML = '<div class="empty-state">No page selected</div>';
      return;
    }

    const page = this.config.pages[this.currentPage];
    const bgOptions = this.getImageOptions().replace(`value="${page.settings.background}"`, `value="${page.settings.background}" selected`);
    
    // Get parent page options - only top-level pages can be parents
    const topLevelPages = Object.keys(this.config.pages).filter(p => !this.config.pages[p].settings.parentPage);
    const parentOptions = '<option value="">-- Top Level (Nav) --</option>' + 
      topLevelPages.filter(p => p !== this.currentPage).map(p => 
        `<option value="${p}" ${page.settings.parentPage === p ? 'selected' : ''}>${p}</option>`
      ).join('');
    
    canvas.innerHTML = `
      <div class="canvas-header">
        <div class="page-settings-row">
          <div class="page-settings-group">
            <label>Parent Page:</label>
            <select onchange="editor.setParentPage(this.value)">${parentOptions}</select>
          </div>
          <div class="page-settings-group">
            <label>Sort Order:</label>
            <input type="number" value="${page.settings.sortOrder || 1}" min="1" onchange="editor.setSortOrder(parseInt(this.value))" style="width: 60px;">
          </div>
          <div class="page-settings-group">
            <label>Background:</label>
            <select onchange="editor.setPageBackground(this.value)">${bgOptions}</select>
          </div>
        </div>
        ${page.settings.background ? `<div class="bg-thumbnail"><img src="${this.getImagePath(page.settings.background)}" alt="Background preview"></div>` : ''}
      </div>
      ${page.elements.length === 0 ? 
        '<div class="empty-state">No elements. Click elements in the left panel to add them.</div>' :
        page.elements.map((el, i) => `
          <div class="element-card ${this.selectedElement === el.id ? 'selected' : ''}" onclick="editor.selectElement('${el.id}')">
            <div class="element-card-header">
              <span class="element-card-type">${el.type}</span>
              <div class="element-card-actions">
                <button onclick="event.stopPropagation(); editor.moveElement(${i}, -1)" ${i === 0 ? 'disabled' : ''}>↑</button>
                <button onclick="event.stopPropagation(); editor.moveElement(${i}, 1)" ${i === page.elements.length - 1 ? 'disabled' : ''}>↓</button>
                <button class="delete-cms-btn" onclick="event.stopPropagation(); editor.deleteElement('${el.id}')">×</button>
              </div>
            </div>
            <div class="element-preview">
              ${this.renderPreview(el)}
            </div>
          </div>
        `).join('')
      }
    `;
  }

  /**
   * Render a preview of an element
   * 
   * Uses Elements.renderElement() to generate the element HTML,
   * then wraps it with site CSS links for proper preview styling.
   * Falls back to a placeholder if rendering fails.
   * 
   * @param {Object} element - Element object with type and props
   * @returns {string} HTML string for element preview
   * 
   * @example
   * const html = editor.renderPreview({ type: 'centered-banner', props: {...} });
   */
  renderPreview(element) {
    const type = element.type || 'unknown';
    
    // Use Elements.renderElement for all types (includes form types)
    let html = '';
    if (typeof Elements !== 'undefined' && Elements.renderElement) {
      try {
        html = Elements.renderElement(element);
      } catch(e) {
        console.warn('Elements.renderElement error:', e);
      }
    }
    
    // Fallback for empty result
    if (!html || html === '') {
      return '<div style="padding:15px;background:#f5f5f5;border:1px solid #ddd;border-radius:4px;text-align:center;color:#666;font-size:13px;">' +
        '<strong style="color:#122560;font-size:14px;">' + type + '</strong><br><br>' +
        '<span>Configure properties in the right panel</span>' +
        '</div>';
    }
    
    // Fix image paths
    html = html.replace(/src="assets\//g, 'src="../assets/');
    
    // Wrap with site CSS - scoped to element-preview-container
    return `
      <link rel="stylesheet" href="../assets/css/base.css">
      <link rel="stylesheet" href="../assets/css/styles.css">
      <div class="element-preview-container">
        <div class="canvas-preview">${html}</div>
      </div>`;
  }

  /**
   * Add a new element to the current page
   * 
   * Creates a new element with the specified type, generates a
   * unique ID, applies default properties, saves to history, and
   * selects the new element for editing.
   * 
   * @param {string} type - Element type (e.g., 'centered-banner', 'spacer')
   * @returns {void}
   * 
   * @example
   * editor.addElement('centered-banner');
   * // Adds a new centered-banner element
   */
  addElement(type) {
    if (!this.currentPage) {
      this.setStatus('Select a page first', 'error');
      return;
    }

    const id = Date.now().toString();
    const props = this.getDefaultProps(type);
    
    this.config.pages[this.currentPage].elements.push({ id, type, props });
    this.saveToState();
    this.renderCanvas();
    this.selectElement(id);
    this.setStatus('Element added');
  }

  /**
   * Get default properties for an element type
   * 
   * Returns a default property object for the given element type,
   * used when creating new elements.
   * 
   * @param {string} type - Element type
   * @returns {Object} Default properties for the element type
   * 
   * @example
   * const props = editor.getDefaultProps('spacer');
   * // Returns: { height: 20 }
   */
  getDefaultProps(type) {
    const defaults = {
      'spacer': { height: 20 },
      'divider': { color: '#E1CFBF', width: '50', style: 'solid' },
      'centered-banner': { heading: 'Heading', subheading: '', ctaText: '', ctaLink: '' },
      'split-visual-left': { image: '', showBanner: false, showBackground: true, label: '', title: '', titleColor: '', description: '', descriptionColor: '', buttonText: '', buttonLink: '', buttonColor: '', buttonTextColor: '', buttonHoverColor: '', buttonHoverTextColor: '' },
      'split-visual-right': { image: '', showBanner: false, showBackground: true, label: '', title: '', titleColor: '', description: '', descriptionColor: '', buttonText: '', buttonLink: '', buttonColor: '', buttonTextColor: '', buttonHoverColor: '', buttonHoverTextColor: '' },
      'centered-text': { content: '', textColor: '', signature: '', signatureColor: '', signatureAlign: 'center' },
      'centered-photo': { image: '', altText: '' },
      'responsive-image': { image: '', altText: '' },
      'card-grid': { cards: [{ title: 'Card', description: '' }], titleColor: '', descriptionColor: '', textAlign: 'center' },
      'timeline': { heading: 'Timeline', headingColor: '', summary: '', summaryColor: '', events: [{ year: '', label: '', link: '' }] },
      'progress-tracker': { heading: 'Progress', headingColor: '', percentage: 0, summary: '', summaryColor: '' },
      'subscribe-banner': { title: 'Subscribe', titleColor: '', summary: '', summaryColor: '', showBackground: true, buttonText: 'Subscribe', buttonColor: '', buttonTextColor: '', buttonHoverColor: '', buttonHoverTextColor: '' },
      'newsletter-form': { heading: '', description: '', buttonText: 'Subscribe', headingColor: '', subheadingColor: '' },
      'contact-form': { heading: 'Contact', description: '', buttonText: 'Send', headingColor: '', subheadingColor: '' },
      'photo-gallery': { imagesList: [], layout: 'grid' }
    };
    return defaults[type] || {};
  }

  /**
   * Select an element for editing
   * 
   * Sets the selected element ID, re-renders the canvas (to show
   * selection highlight) and properties panel (to show editable
   * properties), and opens the properties panel.
   * 
   * @param {string} id - Element ID to select
   * @returns {void}
   * 
   * @example
   * editor.selectElement('1234567890');
   * // Now editing element with ID '1234567890'
   */
  selectElement(id) {
    this.selectedElement = id;
    this.renderCanvas();
    this.renderProperties();
    openPropertiesPanel();
  }

  /**
   * Render the properties panel for selected element
   * 
   * Generates and displays a form with all editable properties
   * for the currently selected element. Uses renderPropertyForm()
   * to generate the form fields based on element type.
   * 
   * @returns {void}
   * 
   * @example
   * editor.renderProperties();
   * // Properties panel shows form for selected element
   */
  renderProperties() {
    const propsPanel = document.getElementById('properties');
    
    // Show placeholder if no element selected
    if (!this.selectedElement) {
      propsPanel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <h3 style="margin:0;">Properties</h3>
        <button class="panel-close-cms-btn cms-btn cms-btn-secondary" onclick="closePropertiesPanel()" style="padding:4px 8px;">&times;</button>
      </div>
      <p style="color: #888; font-size: 0.85rem;">Select an element to edit</p>`;
      return;
    }

    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(el => el.id === this.selectedElement);
    
    if (!element) return;

    propsPanel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <h3 style="margin:0;">${element.type}</h3>
        <button class="panel-close-cms-btn cms-btn cms-btn-secondary" onclick="closePropertiesPanel()" style="padding:4px 8px;">&times;</button>
      </div>` + this.renderPropertyForm(element);
  }

  /**
   * Render the property form for an element
   * 
   * Generates form fields based on element type, including:
   * - Text inputs for simple properties
   * - Textareas for content-rich properties
   * - Select dropdowns for choices (images, pages)
   * - Color pickers with swatches for color properties
   * - Checkboxes for boolean properties
   * - Special array handlers for cards, timeline events, gallery images
   * 
   * @param {Object} element - Element with type and props
   * @returns {string} HTML string for the property form
   * 
   * @example
   * const formHtml = editor.renderPropertyForm(element);
   */
  renderPropertyForm(element) {
    const props = element.props || {};
    const imageOpts = this.getImageOptions();
    const pageOpts = this.getPageOptions();

    // Define fields for each element type
    const fields = {
      'spacer': [
        { name: 'height', label: 'Height (px)', type: 'number', value: props.height || 20 }
      ],
      'divider': [
        { name: 'color', label: 'Color', type: 'color', value: props.color || '#E1CFBF' },
        { name: 'width', label: 'Width (%)', type: 'number', value: props.width || 50 },
        { name: 'style', label: 'Style', type: 'select', options: [
          { value: 'solid', label: 'Solid' },
          { value: 'dashed', label: 'Dashed' },
          { value: 'dotted', label: 'Dotted' },
          { value: 'double', label: 'Double' }
        ], value: props.style || 'solid' }
      ],
      'centered-banner': [
        { name: 'heading', label: 'Heading', type: 'textarea', value: props.heading || '' },
        { name: 'subheading', label: 'Subheading', type: 'textarea', value: props.subheading || '' },
        { name: 'ctaText', label: 'CTA Text', type: 'textarea', value: props.ctaText || '' },
        { name: 'ctaLink', label: 'CTA Link', type: 'text', value: props.ctaLink || '' },
        { name: 'headingColor', label: 'Heading Color', type: 'color', value: props.headingColor || '' },
        { name: 'subheadingColor', label: 'Subheading Color', type: 'color', value: props.subheadingColor || '' },
        { name: 'buttonColor', label: 'Button Color', type: 'color', value: props.buttonColor || '' },
        { name: 'buttonTextColor', label: 'Button Text Color', type: 'color', value: props.buttonTextColor || '' },
        { name: 'buttonHoverColor', label: 'Button Hover Color', type: 'color', value: props.buttonHoverColor || '' },
        { name: 'buttonHoverTextColor', label: 'Button Hover Text Color', type: 'color', value: props.buttonHoverTextColor || '' }
      ],
      'split-visual-left': [
        { name: 'image', label: 'Image', type: 'select', options: imageOpts, value: props.image || '' },
        { name: 'showBanner', label: 'Hide Image', type: 'checkbox', value: props.showBanner || false },
        { name: 'showBackground', label: 'Show Parchment Background', type: 'checkbox', value: props.showBackground !== false },
        { name: 'label', label: 'Label', type: 'textarea', value: props.label || '' },
        { name: 'title', label: 'Title', type: 'textarea', value: props.title || '' },
        { name: 'titleColor', label: 'Title Color', type: 'color', value: props.titleColor || '' },
        { name: 'description', label: 'Description', type: 'textarea', value: props.description || '' },
        { name: 'descriptionColor', label: 'Description Color', type: 'color', value: props.descriptionColor || '' },
        { name: 'buttonText', label: 'Button Text', type: 'textarea', value: props.buttonText || '' },
        { name: 'buttonLink', label: 'Button Link', type: 'text', value: props.buttonLink || '' },
        { name: 'buttonColor', label: 'Button Color', type: 'color', value: props.buttonColor || '' },
        { name: 'buttonTextColor', label: 'Button Text Color', type: 'color', value: props.buttonTextColor || '' },
        { name: 'buttonHoverColor', label: 'Button Hover Color', type: 'color', value: props.buttonHoverColor || '' },
        { name: 'buttonHoverTextColor', label: 'Button Hover Text Color', type: 'color', value: props.buttonHoverTextColor || '' }
      ],
      'split-visual-right': [
        { name: 'image', label: 'Image', type: 'select', options: imageOpts, value: props.image || '' },
        { name: 'showBanner', label: 'Hide Image', type: 'checkbox', value: props.showBanner || false },
        { name: 'showBackground', label: 'Show Parchment Background', type: 'checkbox', value: props.showBackground !== false },
        { name: 'label', label: 'Label', type: 'textarea', value: props.label || '' },
        { name: 'title', label: 'Title', type: 'textarea', value: props.title || '' },
        { name: 'titleColor', label: 'Title Color', type: 'color', value: props.titleColor || '' },
        { name: 'description', label: 'Description', type: 'textarea', value: props.description || '' },
        { name: 'descriptionColor', label: 'Description Color', type: 'color', value: props.descriptionColor || '' },
        { name: 'buttonText', label: 'Button Text', type: 'textarea', value: props.buttonText || '' },
        { name: 'buttonLink', label: 'Button Link', type: 'text', value: props.buttonLink || '' },
        { name: 'buttonColor', label: 'Button Color', type: 'color', value: props.buttonColor || '' },
        { name: 'buttonTextColor', label: 'Button Text Color', type: 'color', value: props.buttonTextColor || '' },
        { name: 'buttonHoverColor', label: 'Button Hover Color', type: 'color', value: props.buttonHoverColor || '' },
        { name: 'buttonHoverTextColor', label: 'Button Hover Text Color', type: 'color', value: props.buttonHoverTextColor || '' }
      ],
      'centered-text': [
        { name: 'content', label: 'Content', type: 'textarea', value: props.content || '' },
        { name: 'textColor', label: 'Text Color', type: 'color', value: props.textColor || '' },
        { name: 'textAlign', label: 'Text Alignment', type: 'select', options: [{ value: 'center', label: 'Center' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }, { value: 'justify', label: 'Justify' }], value: props.textAlign || 'center' },
        { name: 'signature', label: 'Signature', type: 'textarea', value: props.signature || '' },
        { name: 'signatureColor', label: 'Signature Color', type: 'color', value: props.signatureColor || '' },
        { name: 'signatureAlign', label: 'Signature Alignment', type: 'select', options: [{ value: 'center', label: 'Center' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }, { value: 'justify', label: 'Justify' }], value: props.signatureAlign || 'center' }
      ],
      'centered-photo': [
        { name: 'image', label: 'Image', type: 'select', options: imageOpts, value: props.image || '' },
        { name: 'altText', label: 'Alt Text', type: 'text', value: props.altText || '' }
      ],
      'responsive-image': [
        { name: 'image', label: 'Image', type: 'select', options: imageOpts, value: props.image || '' },
        { name: 'altText', label: 'Alt Text', type: 'text', value: props.altText || '' }
      ],
      'card-grid': this.renderCardsArray(props.cards || [], props),
      'timeline': this.renderTimelineArray(props),
      'subscribe-banner': [
        { name: 'title', label: 'Title', type: 'textarea', value: props.title || '' },
        { name: 'titleColor', label: 'Title Color', type: 'color', value: props.titleColor || '' },
        { name: 'summary', label: 'Summary', type: 'textarea', value: props.summary || '' },
        { name: 'summaryColor', label: 'Summary Color', type: 'color', value: props.summaryColor || '' },
        { name: 'showBackground', label: 'Show Parchment Background', type: 'checkbox', value: props.showBackground !== false },
        { name: 'buttonText', label: 'Button Text', type: 'textarea', value: props.buttonText || 'Subscribe' },
        { name: 'successMessage', label: 'Success Message', type: 'textarea', value: props.successMessage || 'Thank you for subscribing!' },
        { name: 'buttonColor', label: 'Button Color', type: 'color', value: props.buttonColor || '' },
        { name: 'buttonTextColor', label: 'Button Text Color', type: 'color', value: props.buttonTextColor || '' },
        { name: 'buttonHoverColor', label: 'Button Hover Color', type: 'color', value: props.buttonHoverColor || '' },
        { name: 'buttonHoverTextColor', label: 'Button Hover Text Color', type: 'color', value: props.buttonHoverTextColor || '' }
      ],
      'progress-tracker': [
        { name: 'heading', label: 'Heading', type: 'textarea', value: props.heading || '' },
        { name: 'headingColor', label: 'Heading Color', type: 'color', value: props.headingColor || '' },
        { name: 'percentage', label: 'Percentage (0-100)', type: 'number', value: props.percentage || 0 },
        { name: 'summary', label: 'Summary', type: 'textarea', value: props.summary || '' },
        { name: 'summaryColor', label: 'Summary Color', type: 'color', value: props.summaryColor || '' }
      ],
      'newsletter-form': [
        { name: 'heading', label: 'Heading', type: 'textarea', value: props.heading || '' },
        { name: 'description', label: 'Description', type: 'textarea', value: props.description || '' },
        { name: 'buttonText', label: 'Button Text', type: 'textarea', value: props.buttonText || 'Subscribe' },
        { name: 'successMessage', label: 'Success Message', type: 'textarea', value: props.successMessage || 'Thank you for subscribing!' },
        { name: 'headingColor', label: 'Heading Color', type: 'color', value: props.headingColor || '' },
        { name: 'subheadingColor', label: 'Description Color', type: 'color', value: props.subheadingColor || '' },
        { name: 'buttonColor', label: 'Button Color', type: 'color', value: props.buttonColor || '' },
        { name: 'buttonTextColor', label: 'Button Text Color', type: 'color', value: props.buttonTextColor || '' },
        { name: 'buttonHoverColor', label: 'Button Hover Color', type: 'color', value: props.buttonHoverColor || '' },
        { name: 'buttonHoverTextColor', label: 'Button Hover Text Color', type: 'color', value: props.buttonHoverTextColor || '' }
      ],
      'contact-form': [
        { name: 'buttonText', label: 'Button Text', type: 'textarea', value: props.buttonText || 'Send' },
        { name: 'successMessage', label: 'Success Message', type: 'textarea', value: props.successMessage || 'Thank you! Your message has been sent.' },
        { name: 'buttonColor', label: 'Button Color', type: 'color', value: props.buttonColor || '' },
        { name: 'buttonTextColor', label: 'Button Text Color', type: 'color', value: props.buttonTextColor || '' },
        { name: 'buttonHoverColor', label: 'Button Hover Color', type: 'color', value: props.buttonHoverColor || '' },
        { name: 'buttonHoverTextColor', label: 'Button Hover Text Color', type: 'color', value: props.buttonHoverTextColor || '' }
      ],
      'mailerlite-embed': [
        { name: 'embedWarning', label: '', type: 'html', html: '<div style="background:#fff3cd;border:1px solid #ffc107;border-radius:4px;padding:10px;margin-bottom:12px;font-size:0.8rem;color:#856404;"><strong>Security Note:</strong> Only paste embed code from trusted sources (like MailerLite). Do not paste code from unknown or untrusted websites.</div>' },
        { name: 'embedCode', label: 'Embed Code (HTML/JS from MailerLite)', type: 'textarea', value: props.embedCode || '' }
      ],
      'photo-gallery': [
        { name: 'imagesList', label: 'Images', type: 'gallery', value: props.imagesList || [] },
        { name: 'layout', label: 'Layout', type: 'select', options: [
          { value: 'grid', label: 'Grid' },
          { value: 'masonry', label: 'Masonry' },
          { value: 'carousel', label: 'Carousel' }
        ], value: props.layout || 'grid' }
      ]
    };

    let html = '';
    const elementFields = fields[element.type] || [];
    
    elementFields.forEach(field => {
      if (typeof field === 'string') {
        html += field;
      } else if (field.isArray) {
        html += field.render ? field.render() : field.html;
      } else if (field.type === 'html') {
        html += field.html || '';
      } else if (field.type === 'raw') {
        html += field.html || '';
      } else if (field.type === 'custom') {
        html += field.render ? field.render() : '';
      } else {
        html += this.renderField(field, element.id);
      }
    });

    return html;
  }

  /**
   * Render a single form field
   * 
   * Generates the HTML for a single form input based on field type:
   * text, textarea, number, select, color, or checkbox.
   * 
   * @param {Object} field - Field configuration
   * @param {string} elementId - Element ID for binding events
   * @returns {string} HTML string for the field
   * 
   * @example
   * const inputHtml = editor.renderField({ name: 'heading', type: 'text', value: 'Hello' }, '123');
   */
  renderField(field, elementId) {
    let input = '';
    if (field.type === 'text') {
      input = `<input type="text" value="${field.value}" onchange="editor.updateProp('${elementId}', '${field.name}', this.value)">`;
    } else if (field.type === 'textarea') {
      input = `<textarea onkeydown="if(event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); this.value += '\\n'; }" onblur="editor.updateProp('${elementId}', '${field.name}', this.value, true)">${field.value}</textarea>`;
    } else if (field.type === 'number') {
      input = `<input type="number" value="${field.value}" onchange="editor.updateProp('${elementId}', '${field.name}', parseInt(this.value))">`;
    } else if (field.type === 'select') {
      let optionsHtml;
      if (typeof field.options === 'string') {
        const curValue = field.value || '';
        if (curValue) {
          optionsHtml = field.options.replace(`value="${curValue}"`, `value="${curValue}" selected`);
        } else {
          optionsHtml = field.options.replace('<option value="">', '<option value="" selected>');
        }
      } else if (Array.isArray(field.options)) {
        optionsHtml = '<option value="">-- None --</option>';
        optionsHtml += field.options.map(opt => 
          `<option value="${opt.value}" ${field.value === opt.value ? 'selected' : ''}>${opt.label}</option>`
        ).join('');
      } else {
        optionsHtml = '<option value="">-- None --</option>';
      }
      input = `<select onchange="editor.updateProp('${elementId}', '${field.name}', this.value)">${optionsHtml}</select>`;
    } else if (field.type === 'color') {
      // Color picker with swatches
      const defaultColors = [
        { hex: '#000000', name: 'Black' },
        { hex: '#ffffff', name: 'White' },
        { hex: '#122560', name: 'Blue' },
        { hex: '#5b0a14', name: 'Red' },
        { hex: '#E1CFBF', name: 'Parchment' }
      ];
      const colorInputId = `color-${elementId}-${field.name.replace('Color', '')}`;
      const swatches = defaultColors.map(c => 
        `<div class="color-swatch" style="background-color: ${c.hex}" title="${c.name}" data-el="${elementId}" data-prop="${field.name}" data-color="${c.hex}"></div>`
      ).join('');
      input = `<div class="color-input-wrap"><input type="color" id="${colorInputId}" value="${field.value || '#000000'}" oninput="editor.updateProp('${elementId}', '${field.name}', this.value, true)" onblur="editor.updateProp('${elementId}', '${field.name}', this.value, true)"><div class="color-swatches">${swatches}</div></div>`;
    } else if (field.type === 'checkbox') {
      input = `<input type="checkbox" ${field.value ? 'checked' : ''} onchange="editor.updateProp('${elementId}', '${field.name}', this.checked)">`;
    }

    return `<div class="form-group"><label>${field.label}</label>${input}</div>`;
  }

  renderCardsArray(cards, props) {
    const cardColors = [
      { hex: '#122560', name: 'Blue' }, { hex: '#5b0a14', name: 'Crimson' }, { hex: '#2B1B12', name: 'Dark' }, { hex: '#000000', name: 'Black' }, { hex: '#ffffff', name: 'White' }, { hex: '#E1CFBF', name: 'Parchment' }, { hex: '#f8ede4', name: 'Light' }
    ];
    
    let html = '<div class="array-group">';
    
    const currentAlign = props.textAlign || '';
    const centerSel = currentAlign === 'center' ? 'selected' : '';
    const leftSel = currentAlign === 'left' ? 'selected' : '';
    const rightSel = currentAlign === 'right' ? 'selected' : '';
    const justifySel = currentAlign === 'justify' ? 'selected' : '';
    html += '<div class="form-group"><label>Text Alignment</label><select onchange="editor.updateCardGridProp(\'textAlign\', this.value, true)">' +
      '<option value="center" ' + centerSel + '>Center</option><option value="left" ' + leftSel + '>Left</option><option value="right" ' + rightSel + '>Right</option><option value="justify" ' + justifySel + '>Justify</option></select></div>';
    
    html += '<div class="form-group"><label>Title Color (all cards)</label><div class="color-input-wrap"><input type="color" id="cardTitleColor" value="' + (props.titleColor || '') + '" oninput="editor.updateCardGridProp(\'titleColor\', this.value, true)" onblur="editor.updateCardGridProp(\'titleColor\', this.value, true)"><div class="color-swatches">' + 
      cardColors.map(function(c) { return '<div class="color-swatch" style="background-color: ' + c.hex + '" title="' + c.name + '" data-prop="titleColor" data-color="' + c.hex + '"></div>'; }).join('') + '</div></div></div>';
    
    html += '<div class="form-group"><label>Description Color (all cards)</label><div class="color-input-wrap"><input type="color" id="cardDescColor" value="' + (props.descriptionColor || '') + '" oninput="editor.updateCardGridProp(\'descriptionColor\', this.value, true)" onblur="editor.updateCardGridProp(\'descriptionColor\', this.value, true)"><div class="color-swatches">' + 
      cardColors.map(function(c) { return '<div class="color-swatch" style="background-color: ' + c.hex + '" title="' + c.name + '" data-prop="descriptionColor" data-color="' + c.hex + '"></div>'; }).join('') + '</div></div></div>';
    
    html += '<div class="array-group-header"><h4>Cards</h4><button class="cms-btn cms-btn-secondary" onclick="editor.addCard()">+ Add Card</button></div>';
    
    cards.forEach((card, i) => {
      html += `
        <div class="array-item">
          <div class="array-item-header">Card ${i + 1}</div>
          <div class="form-group"><label>Title</label><textarea onblur="editor.updateCardProp(${i}, 'title', this.value, true)">${card.title || ''}</textarea></div>
          <div class="form-group"><label>Description</label><textarea onblur="editor.updateCardProp(${i}, 'description', this.value, true)">${card.description || ''}</textarea></div>
          <div class="form-group"><label>Image</label><select onchange="editor.updateCardProp(${i}, 'image', this.value, true)">
            ${this.getImageOptions().replace(`value="${card.image || ''}"`, `value="${card.image || ''}" selected`)}
          </select></div>
          <div class="form-group"><label>Media URL (YouTube/Vimeo)</label><input type="text" value="${card.mediaUrl || ''}" placeholder="https://youtube.com/..." onchange="editor.updateCardProp(${i}, 'mediaUrl', this.value, true)"></div>
          ${card.mediaUrl ? `<div class="media-preview"><iframe src="${this.getMediaEmbedSrc(card.mediaUrl)}" frameborder="0" allowfullscreen></iframe></div>` : ''}
          <button class="cms-btn cms-btn-danger" onclick="editor.removeCard(${i})">Remove</button>
        </div>
      `;
    });
    
    html += '</div>';
    return [{ isArray: true, html }];
  }

  renderTimelineArray(props) {
    const events = props.events || [];
    const headingColors2 = [
      { hex: '#122560', name: 'Blue' }, { hex: '#5b0a14', name: 'Crimson' }, { hex: '#2B1B12', name: 'Dark' }, { hex: '#000000', name: 'Black' }, { hex: '#ffffff', name: 'White' }, { hex: '#E1CFBF', name: 'Parchment' }, { hex: '#f8ede4', name: 'Light' }
    ];
    const summaryColors2 = [
      { hex: '#000000', name: 'Black' }, { hex: '#2B1B12', name: 'Dark' }, { hex: '#5b0a14', name: 'Crimson' }, { hex: '#122560', name: 'Blue' }, { hex: '#E1CFBF', name: 'Parchment' }, { hex: '#f8ede4', name: 'Light' }, { hex: '#ffffff', name: 'White' }
    ];
    const headingSwatches = headingColors2.map(c => `<div class="color-swatch" style="background-color: ${c.hex}" title="${c.name}: ${c.hex}" data-timeline-prop="headingColor" data-color="${c.hex}"></div>`).join('');
    const summarySwatches = summaryColors2.map(c => `<div class="color-swatch" style="background-color: ${c.hex}" title="${c.name}: ${c.hex}" data-timeline-prop="summaryColor" data-color="${c.hex}"></div>`).join('');
    let html = `
      <div class="form-group"><label>Heading</label><textarea onblur="editor.updateTimelineProp('heading', this.value, true)">${props.heading || ''}</textarea></div>
      <div class="form-group"><label>Heading Color</label><input type="color" value="${props.headingColor || ''}" oninput="editor.updateTimelineProp('headingColor', this.value, true)" onblur="editor.updateTimelineProp('headingColor', this.value, true)"><div class="color-swatches">${headingSwatches}</div></div>
      <div class="form-group"><label>Summary</label><textarea onblur="editor.updateTimelineProp('summary', this.value, true)">${props.summary || ''}</textarea></div>
      <div class="form-group"><label>Summary Color</label><input type="color" value="${props.summaryColor || ''}" oninput="editor.updateTimelineProp('summaryColor', this.value, true)" onblur="editor.updateTimelineProp('summaryColor', this.value, true)"><div class="color-swatches">${summarySwatches}</div></div>
      <div class="array-group">
        <div class="array-group-header"><h4>Events</h4><button class="cms-btn cms-btn-secondary" onclick="editor.addTimelineEvent()">+ Add</button></div>
    `;
    
    events.forEach((ev, i) => {
      html += `
        <div class="array-item">
          <div class="array-item-header">Event ${i + 1}</div>
          <div class="form-group"><label>Year</label><textarea onblur="editor.updateTimelineEventProp(${i}, 'year', this.value, true)">${ev.year || ''}</textarea></div>
          <div class="form-group"><label>Label</label><textarea onblur="editor.updateTimelineEventProp(${i}, 'label', this.value, true)">${ev.label || ''}</textarea></div>
          <div class="form-group"><label>Link</label><input type="text" value="${ev.link || ''}" onchange="editor.updateTimelineEventProp(${i}, 'link', this.value, true)" placeholder="e.g., research, about, index"></div>
          <button class="cms-btn cms-btn-danger" onclick="editor.removeTimelineEvent(${i})">Remove</button>
        </div>
      `;
    });
    
    html += '</div>';
    return [{ isArray: true, html }];
  }

  getMediaEmbedSrc(url) {
    if (!url) return '';
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const videoId = url.includes('youtu.be') ? url.split('/').pop() : new URL(url).searchParams.get('v');
      return 'https://www.youtube.com/embed/' + videoId;
    }
    if (url.includes('vimeo.com')) {
      const videoId = url.split('/').pop();
      return 'https://player.vimeo.com/video/' + videoId;
    }
    return '';
  }

  updateCardGridProp(prop, value, fromBlur = false) {
    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(el => el.id === this.selectedElement);
    if (element) {
      element.props[prop] = value;
      this.saveToState();
      if (fromBlur) {
        this.renderCanvas();
        this.renderProperties();
      }
    }
  }

  addCard() {
    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(el => el.id === this.selectedElement);
    if (element) {
      if (!element.props.cards) element.props.cards = [];
      element.props.cards.push({ title: 'New Card', description: '' });
      this.saveToState();
      this.renderCanvas();
      this.renderProperties();
    }
  }

  removeCard(index) {
    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(el => el.id === this.selectedElement);
    if (element && element.props.cards && element.props.cards[index] !== undefined) {
      element.props.cards.splice(index, 1);
      this.saveToState();
      this.renderCanvas();
      this.renderProperties();
    }
  }

  updateCardProp(index, prop, value, fromBlur = false) {
    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(el => el.id === this.selectedElement);
    if (element && element.props.cards && element.props.cards[index]) {
      element.props.cards[index][prop] = value;
      this.saveToState();
      if (fromBlur) {
        this.renderCanvas();
        this.renderProperties();
      }
    }
  }

  updateTimelineProp(prop, value, fromBlur = false) {
    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(el => el.id === this.selectedElement);
    if (element) {
      element.props[prop] = value;
      this.saveToState();
      if (fromBlur) {
        this.renderCanvas();
        this.renderProperties();
      }
    }
  }

  addTimelineEvent() {
    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(el => el.id === this.selectedElement);
    if (element) {
      if (!element.props.events) element.props.events = [];
      element.props.events.push({ year: '', label: '', link: '' });
      this.saveToState();
      this.renderCanvas();
      this.renderProperties();
    }
  }

  removeTimelineEvent(index) {
    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(el => el.id === this.selectedElement);
    if (element && element.props.events && element.props.events[index] !== undefined) {
      element.props.events.splice(index, 1);
      this.saveToState();
      this.renderCanvas();
      this.renderProperties();
    }
  }

  updateTimelineEventProp(index, prop, value, fromBlur = false) {
    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(el => el.id === this.selectedElement);
    if (element && element.props.events && element.props.events[index]) {
      element.props.events[index][prop] = value;
      this.saveToState();
      if (fromBlur) {
        this.renderCanvas();
        this.renderProperties();
      }
    }
  }

  /**
   * Update a property value on an element
   * 
   * Finds the element by ID and updates the specified property.
   * Saves the state to history and re-renders the canvas and
   * properties panel.
   * 
   * @param {string} elementId - ID of the element to update
   * @param {string} prop - Property name to update
   * @param {*} value - New value for the property
   * @returns {void}
   * 
   * @example
   * editor.updateProp('123', 'heading', 'New Heading');
   */
  updateProp(elementId, prop, value, fromBlur = false) {
    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(el => el.id === elementId);
    if (element) {
      element.props[prop] = value;
      this.saveToState();
      if (fromBlur) {
        this.renderCanvas();
        this.renderProperties();
      }
    }
  }

  /**
   * Update element in canvas without full re-render
   * 
   * Optimized update that only updates a specific element's
   * preview in the canvas, avoiding full canvas re-render.
   * Useful for real-time preview updates.
   * 
   * @param {string} elementId - ID of element to update
   * @returns {void}
   * 
   * @example
   * editor.updateElementInCanvas('123');
   */
  updateElementInCanvas(elementId) {
    const el = document.getElementById(`element-${elementId}`);
    if (!el) return;
    
    const page = this.config.pages[this.currentPage];
    const element = page.elements.find(e => e.id === elementId);
    if (!element) return;
    
    const type = element.type || 'unknown';
    let html = '';
    if (typeof Elements !== 'undefined' && Elements.renderElement) {
      try {
        html = Elements.renderElement(element);
      } catch(e) {
        console.warn('Elements.renderElement error:', e);
      }
    }
    
    if (!html || html === '') {
      html = '<div style="padding:15px;background:#f5f5f5;border:1px solid #ddd;border-radius:4px;text-align:center;color:#666;font-size:13px;">' +
        '<strong style="color:#122560;font-size:14px;">' + type + '</strong><br><br>' +
        '<span>Configure properties in the right panel</span>' +
        '</div>';
    }
    
    el.innerHTML = html;
  }

  /**
   * Move an element up or down in the list
   * 
   * Swaps the element with its neighbor (above or below) in the
   * elements array. Does nothing if at the boundary.
   * 
   * @param {number} index - Current index of the element
   * @param {number} direction - Direction: -1 for up, 1 for down
   * @returns {void}
   * 
   * @example
   * editor.moveElement(2, -1); // Move element at index 2 up one position
   */
  moveElement(index, direction) {
    const page = this.config.pages[this.currentPage];
    const newIndex = index + direction;
    if (newIndex >= 0 && newIndex < page.elements.length) {
      const temp = page.elements[index];
      page.elements[index] = page.elements[newIndex];
      page.elements[newIndex] = temp;
      this.saveToState();
      this.renderCanvas();
    }
  }

  /**
   * Delete an element from the current page
   * 
   * Removes the element from the page's elements array, clears
   * selection, saves to history, and re-renders.
   * 
   * @param {string} id - ID of element to delete
   * @returns {void}
   * 
   * @example
   * editor.deleteElement('123');
   */
  deleteElement(id) {
    const page = this.config.pages[this.currentPage];
    page.elements = page.elements.filter(el => el.id !== id);
    this.selectedElement = null;
    this.saveToState();
    this.renderCanvas();
    this.renderProperties();
    this.setStatus('Element deleted');
  }

  /**
   * Set the background image for a page
   * 
   * @param {string} value - Image path to set as background
   * @returns {void}
   */
  setPageBackground(value) {
    if (this.currentPage) {
      this.config.pages[this.currentPage].settings.background = value;
      this.saveToState();
      this.renderCanvas();
    }
  }

  /**
   * Set the parent page for the current page
   * 
   * @param {string} value - Parent page slug, or empty for top-level
   * @returns {void}
   */
  setParentPage(value) {
    if (this.currentPage) {
      const parentPage = value || null;
      this.config.pages[this.currentPage].settings.parentPage = parentPage;
      
      // Auto-generate slug based on parent and sort order
      if (parentPage) {
        const sortOrder = this.config.pages[this.currentPage].settings.sortOrder || 2;
        this.renamePage(this.currentPage, `${parentPage}/${sortOrder}`);
      }
      
      this.saveToState();
      this.renderPageTabs();
      this.renderCanvas();
    }
  }

  /**
   * Set the sort order for the current page
   * 
   * @param {number} value - Sort order number (1 or higher)
   * @returns {void}
   */
  setSortOrder(value) {
    if (this.currentPage && value >= 1) {
      this.config.pages[this.currentPage].settings.sortOrder = value;
      
      // If has parent, update slug
      const parentPage = this.config.pages[this.currentPage].settings.parentPage;
      if (parentPage) {
        this.renamePage(this.currentPage, `${parentPage}/${value}`);
      }
      
      this.saveToState();
      this.renderPageTabs();
    }
  }

  /**
   * Rename a page (update its slug/key)
   * 
   * @param {string} oldSlug - Current page slug
   * @param {string} newSlug - New page slug
   * @returns {void}
   */
  renamePage(oldSlug, newSlug) {
    if (oldSlug === newSlug || this.config.pages[newSlug]) return;
    
    const pageData = this.config.pages[oldSlug];
    delete this.config.pages[oldSlug];
    this.config.pages[newSlug] = pageData;
    this.currentPage = newSlug;
  }

  /**
   * Show the add page modal dialog
   * 
   * @returns {void}
   */
  showAddPageModal() {
    document.getElementById('modalTitle').textContent = 'Add Page';
    
    // Get top-level pages for parent dropdown
    const topLevelPages = Object.keys(this.config.pages).filter(p => !this.config.pages[p].settings.parentPage);
    const parentOptions = '<option value="">-- Top Level (in Nav) --</option>' + 
      topLevelPages.map(p => `<option value="${p}">${p}</option>`).join('');
    
    document.getElementById('modalBody').innerHTML = `
      <div class="form-group">
        <label>Page Label</label>
        <input type="text" id="newPageLabel" placeholder="e.g., My New Page">
      </div>
      <div class="form-group">
        <label>Parent Page (optional)</label>
        <select id="newPageParent">
          ${parentOptions}
        </select>
      </div>
      <div class="form-group">
        <label>Sort Order (if child page)</label>
        <input type="number" id="newPageSortOrder" value="2" min="2" style="width: 60px;">
      </div>
      <p style="font-size: 0.75rem; color: #888; margin-top: 10px;">
        <strong>Top-level:</strong> Page auto-added to main navigation.<br>
        <strong>With parent:</strong> Creates child page linked via Prev/Next buttons.<br>
        <strong>Sort Order:</strong> Controls child page sequence (2, 3, 4...).
      </p>
    `;
    document.getElementById('modalConfirm').onclick = () => this.addPage();
    document.getElementById('modalOverlay').classList.add('active');
  }

  /**
   * Add a new page based on modal input
   * 
   * @returns {void}
   */
  addPage() {
    const label = document.getElementById('newPageLabel').value.trim();
    if (!label) return;
    
    const parent = document.getElementById('newPageParent').value;
    const sortOrder = parseInt(document.getElementById('newPageSortOrder').value) || 2;
    
    // Generate slug based on parent
    let slug;
    if (parent) {
      slug = `${parent}/${sortOrder}`;
    } else {
      slug = this.slugify(label);
    }
    
    if (this.config.pages[slug]) {
      this.setStatus('Page already exists', 'error');
      return;
    }

    // Create the new page
    this.config.pages[slug] = {
      settings: { 
        background: '', 
        parentPage: parent || null, 
        sortOrder: sortOrder 
      },
      elements: [
        { id: '1', type: 'centered-banner', props: { heading: label, subheading: '', ctaText: '', ctaLink: '' } }
      ]
    };
    
    // Auto-add to nav for top-level pages
    let statusMsg = 'Page added';
    if (!parent) {
      const navItem = {
        label: label,
        href: slug,
        class: 'nav-' + slug
      };
      this.config.nav.items.push(navItem);
      statusMsg = 'Page added - auto-added to nav (use sortOrder to reorder)';
    } else {
      statusMsg = 'Page added as child page - linked from ' + parent + ' via Prev/Next';
    }

    this.closeModal();
    this.saveToState();
    this.renderPageTabs();
    this.renderNavItems();
    this.renderSettings();
    this.renderJson();
    this.selectPage(slug);
    this.setStatus(statusMsg);
  }

  /**
   * Delete a page
   * 
   * @param {string} slug - Page slug to delete
   * @returns {void}
   */
  deletePage(slug) {
    const pageData = this.config.pages[slug];
    const isTopLevel = pageData && !pageData.settings.parentPage;
    
    let warningMsg = `Delete page "${slug}"? This cannot be undone.`;
    if (isTopLevel) {
      warningMsg = `Delete page "${slug}"? This will ALSO remove it from the main navigation. This cannot be undone.`;
    }
    
    if (!confirm(warningMsg)) return;
    
    // Remove from nav if top-level page
    if (isTopLevel) {
      this.config.nav.items = this.config.nav.items.filter(item => {
        const navSlug = item.href.replace('.html', '');
        return navSlug !== slug && item.href !== slug;
      });
    }
    
    delete this.config.pages[slug];
    if (this.currentPage === slug) {
      this.currentPage = null;
      this.selectedElement = null;
    }
    this.saveToState();
    this.renderPageTabs();
    this.renderNavItems();
    this.renderSettings();
    this.renderJson();
    this.renderCanvas();
    this.renderProperties();
    this.setStatus('Page deleted - removed from nav');
  }

  /**
   * Close the modal dialog
   * 
   * @returns {void}
   */
  closeModal() {
    document.getElementById('modalOverlay').classList.remove('active');
  }

  // === Navigation Item Methods ===

  /**
   * Render navigation items in the nav tab
   * 
   * @returns {void}
   */
  renderNavItems() {
    const container = document.getElementById('navItems');
    container.innerHTML = this.config.nav.items.map((item, i) => `
      <div class="nav-item">
        <label>Label</label>
        <input type="text" class="nav-label" value="${item.label}" onchange="editor.updateNavItem(${i}, 'label', this.value)">
        <label>Href</label>
        <input type="text" class="nav-href" value="${item.href}" onchange="editor.updateNavItem(${i}, 'href', this.value)">
        <label>Class</label>
        <input type="text" class="nav-class" value="${item.class || ''}" onchange="editor.updateNavItem(${i}, 'class', this.value)">
        <button onclick="editor.moveNavItem(${i}, -1)" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button onclick="editor.moveNavItem(${i}, 1)" ${i === this.config.nav.items.length - 1 ? 'disabled' : ''}>↓</button>
        <button onclick="editor.deleteNavItem(${i})">×</button>
      </div>
    `).join('');

    this.renderNavPreview();
  }

  /**
   * Render a preview of the navigation
   * 
   * @returns {void}
   */
  renderNavPreview() {
    const preview = document.getElementById('navPreview');
    if (!this.config.nav || !this.config.nav.items || this.config.nav.items.length === 0) {
      preview.innerHTML = '<p style="color: #888; font-size: 0.85rem;">No nav items yet. Add one above.</p>';
      return;
    }
    preview.innerHTML = `
      <ul class="nav-list">
        ${this.config.nav.items.map(item => 
          `<li><a href="${item.href}" class="${item.class || ''}">${item.label}</a></li>`
        ).join('')}
      </ul>
    `;
  }

  /**
   * Add a new navigation item
   * 
   * @returns {void}
   */
  addNavItem() {
    this.config.nav.items.push({ label: 'New', href: '', class: '' });
    this.saveToState();
    this.renderNavItems();
  }

  /**
   * Update a navigation item property
   * 
   * @param {number} index - Index of the nav item
   * @param {string} prop - Property to update
   * @param {*} value - New value
   * @returns {void}
   */
  updateNavItem(index, prop, value) {
    this.config.nav.items[index][prop] = value;
    this.saveToState();
    this.renderNavPreview();
  }

  /**
   * Move a navigation item up or down
   * 
   * @param {number} index - Current index
   * @param {number} direction - Direction: -1 or 1
   * @returns {void}
   */
  moveNavItem(index, direction) {
    const newIndex = index + direction;
    if (newIndex >= 0 && newIndex < this.config.nav.items.length) {
      const temp = this.config.nav.items[index];
      this.config.nav.items[index] = this.config.nav.items[newIndex];
      this.config.nav.items[newIndex] = temp;
      this.saveToState();
      this.renderNavItems();
    }
  }

  /**
   * Delete a navigation item
   * 
   * @param {number} index - Index of item to delete
   * @returns {void}
   */
  deleteNavItem(index) {
    const item = this.config.nav.items[index];
    if (!confirm(`Remove "${item.label}" from navigation? The page will still exist on the site but won't appear in the menu.`)) return;
    
    this.config.nav.items.splice(index, 1);
    this.saveToState();
    this.renderNavItems();
    this.renderJson();
  }

  // === Footer Methods ===

  /**
   * Render footer configuration form
   * 
   * @returns {void}
   */
  renderFooter() {
    document.getElementById('footerName').value = this.config.footer.name || '';
    document.getElementById('footerText').value = this.config.footer.copyright.text || '';
    document.getElementById('footerLinkText').value = this.config.footer.copyright.linkText || '';
    document.getElementById('footerLinkUrl').value = this.config.footer.copyright.linkUrl || '';

    const container = document.getElementById('socialItems');
    const platforms = [
      { key: 'spotify', icon: 'fa-spotify' },
      { key: 'linkedin', icon: 'fa-linkedin-in' },
      { key: 'instagram', icon: 'fa-instagram' },
      { key: 'discord', icon: 'fa-discord' },
      { key: 'youtube', icon: 'fa-youtube' }
    ];
    container.innerHTML = platforms.map(p => `
      <div class="social-item">
        <input type="checkbox" class="social-enable" ${this.config.footer.social[p.key].enabled ? 'checked' : ''} onchange="editor.updateSocial('${p.key}', 'enabled', this.checked)">
        <i class="fab ${p.icon}"></i>
        <span class="social-label">${p.key}</span>
        <input type="text" class="social-url" value="${this.config.footer.social[p.key].url || ''}" onchange="editor.updateSocial('${p.key}', 'url', this.value)">
      </div>
    `).join('');
  }

  /**
   * Update a social platform property
   * 
   * @param {string} platform - Platform key
   * @param {string} prop - Property to update
   * @param {*} value - New value
   * @returns {void}
   */
  updateSocial(platform, prop, value) {
    this.config.footer.social[platform][prop] = value;
    this.saveToState();
    this.renderCanvas();
  }

  /**
   * Update footer copyright from form
   * 
   * @returns {void}
   */
  updateFooter() {
    this.config.footer.name = document.getElementById('footerName').value;
    this.config.footer.copyright.text = document.getElementById('footerText').value;
    this.config.footer.copyright.linkText = document.getElementById('footerLinkText').value;
    this.config.footer.copyright.linkUrl = document.getElementById('footerLinkUrl').value;
    this.saveToState();
  }

  // === Settings Methods ===

  /**
   * Render site settings form
   * 
   * @returns {void}
   */
  renderSettings() {
    document.getElementById('siteTitle').value = this.config.site.title || '';
    document.getElementById('logoText').value = this.config.site.logoText || '';
    
    // Logo image
    const logoImageSelect = document.getElementById('logoImage');
    const logoOptions = this.getImageOptions();
    const logoValue = this.config.site.logoImage || '';
    logoImageSelect.innerHTML = logoOptions.replace(`value="${logoValue}"`, `value="${logoValue}" selected`);
    
    // Default background
    const bgSelect = document.getElementById('defaultBg');
    const bgOptions = this.getImageOptions();
    const bgValue = this.config.site.defaultBg || '';
    bgSelect.innerHTML = bgOptions.replace(`value="${bgValue}"`, `value="${bgValue}" selected`);
    
    // Favicon
    const favSelect = document.getElementById('favicon');
    const favOptions = this.getImageOptions();
    const favValue = this.config.site.favicon || '';
    favSelect.innerHTML = favOptions.replace(`value="${favValue}"`, `value="${favValue}" selected`);
  }

  /**
   * Update a site setting
   * 
   * @param {string} id - Setting ID
   * @param {*} value - New value
   * @returns {void}
   */
  updateSetting(id, value) {
    if (id === 'siteTitle') {
      this.config.site.title = value;
    } else if (id === 'logoText') {
      this.config.site.logoText = value;
    } else if (id === 'logoImage') {
      this.config.site.logoImage = value;
    } else if (id === 'defaultBg') {
      this.config.site.defaultBg = value;
    } else if (id === 'favicon') {
      this.config.site.favicon = value;
    }
    this.saveToState();
  }

  /**
   * Get full image path with ../ prefix
   * 
   * @param {string} path - Relative path
   * @returns {string} Full path
   */
  getImagePath(path) {
    if (!path) return path;
    if (path.startsWith('http') || path.startsWith('data:')) return path;
    return '../' + path;
  }

  // === Image Library Methods ===

  /**
   * Render images in the images tab
   * 
   * @returns {void}
   */
  renderImages() {
    const container = document.getElementById('imagesGrid');
    container.innerHTML = this.images.map((img, i) => `
      <div class="image-thumb">
        <img src="${this.getImagePath(img.value)}" alt="${img.value}">
        <div class="image-name">${img.value.split('/').pop()}</div>
        <button class="delete-image" onclick="editor.deleteImage(${i})">×</button>
      </div>
    `).join('');
  }

  /**
   * Upload a new image
   * 
   * @param {HTMLInputElement} input - File input element
   * @returns {void}
   */
  uploadImage(input) {
    if (!input.files[0]) return;
    
    const file = input.files[0];
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const newImage = { value: 'assets/images/' + file.name };
      this.images.push(newImage);
      this.saveImagesToState();
      this.renderImages();
      this.setStatus('Image added - download images.json');
    };
    
    reader.readAsDataURL(file);
  }

  /**
   * Delete an image from the library
   * 
   * @param {number} index - Index of image to delete
   * @returns {void}
   */
  deleteImage(index) {
    if (!confirm('Remove this image from library?')) return;
    
    this.images.splice(index, 1);
    this.saveImagesToState();
    this.renderImages();
    this.setStatus('Image removed');
  }

  /**
   * Save images to downloadable JSON file
   * 
   * @returns {void}
   */
  saveImagesToState() {
    const imagesJson = { images: this.images };
    const blob = new Blob([JSON.stringify(imagesJson, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'images.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  // === JSON Editor Methods ===

  /**
   * Render JSON editor with current config
   * 
   * @returns {void}
   */
  renderJson() {
    document.getElementById('jsonEditor').value = JSON.stringify(this.config, null, 2);
  }

  /**
   * Save JSON from editor to config
   * 
   * @returns {void}
   */
  saveJson() {
    try {
      this.config = JSON.parse(document.getElementById('jsonEditor').value);
      this.saveToState();
      this.renderPageTabs();
      this.setStatus('JSON Saved');
    } catch (e) {
      this.setStatus('Invalid JSON', 'error');
    }
  }

  /**
   * Format JSON in the editor
   * 
   * @returns {void}
   */
  formatJson() {
    const textarea = document.getElementById('jsonEditor');
    try {
      const parsed = JSON.parse(textarea.value);
      textarea.value = JSON.stringify(parsed, null, 2);
    } catch (e) {
      this.setStatus('Invalid JSON', 'error');
    }
  }

  /**
   * Render images JSON editor
   * 
   * @returns {void}
   */
  renderImagesJson() {
    document.getElementById('imagesJsonEditor').value = JSON.stringify(this.images, null, 2);
  }

  /**
   * Save images JSON from editor
   * 
   * @returns {void}
   */
  saveImagesJson() {
    try {
      this.images = JSON.parse(document.getElementById('imagesJsonEditor').value);
      this.renderImages();
      this.setStatus('Images JSON Saved');
    } catch (e) {
      this.setStatus('Invalid JSON', 'error');
    }
  }

  /**
   * Format images JSON in editor
   * 
   * @returns {void}
   */
  formatImagesJson() {
    const textarea = document.getElementById('imagesJsonEditor');
    try {
      const parsed = JSON.parse(textarea.value);
      textarea.value = JSON.stringify(parsed, null, 2);
    } catch (e) {
      this.setStatus('Invalid JSON', 'error');
    }
  }

  /**
   * Download images.json file
   * 
   * @returns {void}
   */
  downloadImagesJson() {
    const textarea = document.getElementById('imagesJsonEditor');
    try {
      const parsed = JSON.parse(textarea.value);
      const content = JSON.stringify(parsed, null, 2);
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'images.json';
      a.click();
      URL.revokeObjectURL(url);
      this.setStatus('images.json downloaded');
    } catch (e) {
      this.setStatus('Invalid JSON - cannot download', 'error');
    }
  }

  // === History / Undo-Redo Methods ===

  /**
   * Save current state to history stack
   * 
   * @returns {void}
   */
  saveToState() {
    this.history.push(JSON.parse(JSON.stringify(this.config)));
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
    this.redoStack = [];
    this.updateUndoRedo();
    this.renderJson();
  }

  /**
   * Undo the last change
   * 
   * @returns {void}
   */
  undo() {
    if (this.history.length === 0) return;
    
    this.redoStack.push(JSON.parse(JSON.stringify(this.config)));
    this.config = this.history.pop();
    this.updateUndoRedo();
    this.renderAll();
    this.setStatus('Undo');
  }

  /**
   * Redo the last undone change
   * 
   * @returns {void}
   */
  redo() {
    if (this.redoStack.length === 0) return;
    
    this.history.push(JSON.parse(JSON.stringify(this.config)));
    this.config = this.redoStack.pop();
    this.updateUndoRedo();
    this.renderAll();
    this.setStatus('Redo');
  }

  /**
   * Update undo/redo button states
   * 
   * @returns {void}
   */
  updateUndoRedo() {
    document.getElementById('undoBtn').disabled = this.history.length === 0;
    document.getElementById('redoBtn').disabled = this.redoStack.length === 0;
  }

  /**
   * Render all UI components
   * 
   * @returns {void}
   */
  renderAll() {
    this.renderPageTabs();
    this.renderCanvas();
    this.renderNavItems();
    this.renderFooter();
    this.renderSettings();
    this.renderJson();
  }

  /**
   * Reset to default configuration
   * 
   * @returns {void}
   */
  resetDefaults() {
    if (!confirm('Reset all to defaults? This will erase ALL current changes. To restore your last saved config, click Reload to load from the server.')) return;
    
    this.config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    this.history = [];
    this.redoStack = [];
    this.updateUndoRedo();
    this.renderAll();
    this.setStatus('Reset to defaults');
  }

  /**
   * Download config.json file
   * 
   * @returns {void}
   */
  download() {
    const blob = new Blob([JSON.stringify(this.config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'config.json';
    a.click();
    URL.revokeObjectURL(url);
    this.setStatus('Downloaded');
  }

  /**
   * Reload configuration from server
   * 
   * @async
   * @returns {void}
   */
  async reload() {
    if (!confirm('Reload from server? Unsaved changes will be lost.')) return;
    
    await this.loadConfig();
    this.history = [];
    this.redoStack = [];
    this.updateUndoRedo();
    this.renderAll();
    this.setStatus('Reloaded from server');
  }

  /**
   * Set the status message
   * 
   * @param {string} message - Status message
   * @param {string} [type] - Optional type ('error' or default)
   * @returns {void}
   */
  setStatus(message, type = 'normal') {
    const status = document.getElementById('status');
    if (status) {
      status.textContent = message;
      status.className = type === 'error' ? 'toolbar-status status-error' : 'toolbar-status';
    }
  }
}

export { CMSEditor };
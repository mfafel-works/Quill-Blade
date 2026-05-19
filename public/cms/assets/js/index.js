/**
 * =============================================================================
 * INDEX.JS - CMS Modular System Main Entry Point
 * =============================================================================
 * 
 * This is the main entry point for the CMS JavaScript modular system.
 * It imports all modules and initializes the CMS editor functionality.
 * 
 * This single file should be imported in cms-editor.html to load
 * all CMS functionality.
 * 
 * Usage in HTML:
 *   <script type="module" src="js/index.js"></script>
 *   <script src="assets/js/canvas-detector.js"></script>
 * 
 * Module Structure:
 *   - auth.js     : Authentication, login, session management
 *   - config.js  : Default config, site rendering functions
 *   - editor.js  : CMSEditor class for page/element editing
 *   - ui.js      : UI utility functions (panels, modals)
 *   - elements.js: Element rendering (re-exports from external)
 * 
 * =============================================================================
 */

// Import all modules
import { CMS, hashPassword } from './auth.js';
import { DEFAULT_CONFIG, getCurrentPage } from './config.js';
import { CMSEditor } from './editor.js';
import { openPropertiesPanel, closePropertiesPanel, closeAllPanels, setStatus, initUIFunctions } from './ui.js';
import { openPreview, closePreview } from './preview.js';

// Make global functions available for HTML onclick handlers
// Initialize UI functions
initUIFunctions();

// Make CMS and CMSEditor available globally (referenced by onclick handlers)
window.CMS = CMS;
window.CMSEditor = CMSEditor;

// Create global editor instance
const editor = new CMSEditor();
window.editor = editor;

// Make preview functions available globally
window.openPreview = openPreview;
window.closePreview = closePreview;

// Attach editor methods to CMS object for convenience
// (CMS.renderElementHTML already references Elements.renderElement)
CMS.editor = editor;

// Initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', async () => {
    // Initialize the editor first
    await editor.init();
    
    // Then initialize CMS auth (which also loads the preview)
    await CMS.init();
    
    console.log('CMS Modular System Initialized');
  });
} else {
  (async () => {
    await editor.init();
    await CMS.init();
    console.log('CMS Modular System Initialized');
  })();
}

// Export for potential external use
export { CMS, CMSEditor, editor, DEFAULT_CONFIG, getCurrentPage };
/**
 * =============================================================================
 * UI.JS - CMS UI Utility Functions Module
 * =============================================================================
 * 
 * This module contains utility functions for UI interactions in the CMS
 * editor, including panel management, modal handling, and common UI helpers.
 * These functions are typically called from HTML onclick handlers.
 * 
 * Dependencies:
 *   - None (standalone utilities)
 * 
 * Public API:
 *   - openPropertiesPanel() - Open the properties panel
 *   - closePropertiesPanel() - Close the properties panel
 *   - closeAllPanels() - Close all side panels
 *   - showModal(title, body, onConfirm) - Show a modal dialog
 *   - hideModal() - Hide the modal dialog
 *   - setStatus(message, type) - Set the status message
 * 
 * =============================================================================
 */

/**
 * Open the properties panel (right sidebar)
 * 
 * Removes the 'hidden' class from the properties panel element
 * to make it visible. This panel shows element properties when
 * an element is selected in the canvas.
 * 
 * @returns {void}
 * 
 * @example
 * openPropertiesPanel();
 */
function openPropertiesPanel() {
  const panel = document.getElementById('properties');
  if (panel) {
    panel.classList.remove('hidden');
    
    const rightPanel = panel.closest('.right-panel');
    if (rightPanel) {
      rightPanel.classList.add('open');
    }
  }
}

/**
 * Close the properties panel (right sidebar)
 * 
 * Adds the 'hidden' class to the properties panel to hide it.
 * Called when deselecting an element or when explicitly closing.
 * 
 * @returns {void}
 * 
 * @example
 * closePropertiesPanel();
 */
function closePropertiesPanel() {
  const panel = document.getElementById('properties');
  if (panel) {
    panel.classList.add('hidden');
    
    const rightPanel = panel.closest('.right-panel');
    if (rightPanel) {
      rightPanel.classList.remove('open');
    }
  }
}

/**
 * Close all side panels
 * 
 * Closes both the properties panel and any other visible panels.
 * Typically called when switching tabs to clear the UI state.
 * 
 * @returns {void}
 * 
 * @example
 * closeAllPanels();
 */
function closeAllPanels() {
  const propertiesPanel = document.getElementById('properties');
  if (propertiesPanel) {
    propertiesPanel.classList.add('hidden');
  }
  
  const leftPanel = document.querySelector('.left-panel');
  if (leftPanel) {
    leftPanel.classList.remove('open');
  }
  
  document.body.classList.remove('left-panel-open');
  
  const overlay = document.querySelector('.panel-overlay');
  if (overlay) {
    overlay.classList.remove('open');
  }
}

/**
 * Show a modal dialog
 * 
 * Displays a modal overlay with the specified title, body content,
 * and confirmation callback. Used for add page, delete confirmation,
 * and other interactive dialogs.
 * 
 * @param {string} title - Modal title text
 * @param {string} body - Modal body HTML content
 * @param {Function} onConfirm - Callback function when confirm button clicked
 * @returns {void}
 * 
 * @example
 * showModal('Add Page', '<p>Enter page name:</p><input id="pageName">', () => {
 *   console.log('Confirmed!');
 * });
 */
function showModal(title, body, onConfirm) {
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');
  const modalConfirm = document.getElementById('modalConfirm');
  const modalOverlay = document.getElementById('modalOverlay');
  
  if (modalTitle) modalTitle.textContent = title;
  if (modalBody) modalBody.innerHTML = body;
  if (modalConfirm) modalConfirm.onclick = onConfirm;
  if (modalOverlay) modalOverlay.classList.add('active');
}

/**
 * Hide the modal dialog
 * 
 * Removes the 'active' class from the modal overlay to hide it.
 * Called after confirming or cancelling a modal action.
 * 
 * @returns {void}
 * 
 * @example
 * hideModal();
 */
function hideModal() {
  const modalOverlay = document.getElementById('modalOverlay');
  if (modalOverlay) {
    modalOverlay.classList.remove('active');
  }
}

/**
 * Set the status message in the toolbar
 * 
 * Updates the status element in the CMS toolbar with a message.
 * Optionally applies an error style for error messages.
 * 
 * @param {string} message - Status message to display
 * @param {string} [type='normal'] - Message type: 'normal' or 'error'
 * @returns {void}
 * 
 * @example
 * setStatus('Element added');
 * setStatus('Invalid input', 'error');
 */
function setStatus(message, type = 'normal') {
  const status = document.getElementById('status');
  if (status) {
    status.textContent = message;
    if (type === 'error') {
      status.classList.add('status-error');
    } else {
      status.classList.remove('status-error');
    }
  }
}

/**
 * Toggle the left elements panel
 * 
 * Toggles the visibility of the left panel that contains
 * the element library. Uses CSS class on body to track state.
 * 
 * @returns {void}
 * 
 * @example
 * toggleLeftPanel();
 */
function toggleLeftPanel() {
  const panel = document.querySelector('.left-panel');
  const overlay = document.querySelector('.panel-overlay');
  if (panel) {
    const isOpen = panel.classList.contains('open');
    panel.classList.toggle('open');
    document.body.classList.toggle('left-panel-open');
    if (overlay) {
      overlay.classList.toggle('open', !isOpen);
    }
  }
}

/**
 * Toggle the preview mode
 * 
 * Switches between edit mode and preview mode in the CMS.
 * In preview mode, the editor UI is hidden and only the
 * site content is shown.
 * 
 * @returns {void}
 * 
 * @example
 * togglePreview();
 */
function togglePreview() {
  const mainEditor = document.getElementById('main-editor');
  const previewContainer = document.getElementById('preview-container');
  
  if (mainEditor && previewContainer) {
    if (mainEditor.style.display === 'none') {
      mainEditor.style.display = 'block';
      previewContainer.style.display = 'none';
    } else {
      mainEditor.style.display = 'none';
      previewContainer.style.display = 'block';
    }
  }
}

/**
 * Initialize global UI functions
 * 
 * Makes all UI utility functions available globally so they can
 * be called from HTML onclick handlers. This is necessary because
 * the CMS HTML uses inline event handlers that reference these
 * functions by name.
 * 
 * @returns {void}
 * 
 * @example
 * initUIFunctions();
 */
function initUIFunctions() {
  // Make functions globally accessible for HTML onclick handlers
  window.openPropertiesPanel = openPropertiesPanel;
  window.closePropertiesPanel = closePropertiesPanel;
  window.closeAllPanels = closeAllPanels;
  window.showModal = showModal;
  window.hideModal = hideModal;
  window.setStatus = setStatus;
  window.togglePreview = togglePreview;
  window.toggleLeftPanel = toggleLeftPanel;
}

export { 
  openPropertiesPanel, 
  closePropertiesPanel, 
  closeAllPanels, 
  showModal, 
  hideModal, 
  setStatus,
  togglePreview,
  toggleLeftPanel,
  initUIFunctions
};
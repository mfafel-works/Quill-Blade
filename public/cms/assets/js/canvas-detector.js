/**
 * Canvas Responsive Detector
 * 
 * Detects the actual canvas container width and applies responsive behavior
 * based on that width, not the viewport width. This ensures the preview
 * accurately represents how elements will render on the actual site.
 * 
 * Site uses these breakpoints:
 * - Desktop: min-width 1001px
 * - Tablet: max-width 927px
 * - Mobile: max-width 768px
 * 
 * Since the canvas is only ~50% of viewport, we map:
 * - Canvas width >= 1001px → Desktop mode
 * - Canvas width 928-1000px → Desktop-like (no zoom, centered)
 * - Canvas width 769-927px → Tablet mode
 * - Canvas width <= 768px → Mobile mode
 */

(function() {
  'use strict';
  
  const BREAKPOINTS = {
    desktop: 1001,
    tabletMax: 1000,
    tablet: 928,
    mobileMax: 927,
    mobile: 769,
    smallMobileMax: 768
  };
  
  let currentMode = null;
  
  function getCanvasWidth() {
    const canvas = document.querySelector('.center-panel') || document.querySelector('.canvas');
    if (!canvas) return 0;
    
    const rect = canvas.getBoundingClientRect();
    return rect.width;
  }
  
  function determineMode(width) {
    if (width >= BREAKPOINTS.desktop) {
      return 'desktop';
    } else if (width >= BREAKPOINTS.tablet) {
      return 'desktop-like';
    } else if (width >= BREAKPOINTS.mobile) {
      return 'tablet';
    } else {
      return 'mobile';
    }
  }
  
  function applyModeClasses(mode) {
    // Add mode to the canvas wrapper (affects all children)
    const canvas = document.querySelector('.canvas');
    const centerPanel = document.querySelector('.center-panel');
    
    // Remove all mode classes from both
    if (canvas) {
      canvas.classList.remove('canvas-desktop', 'canvas-desktop-like', 'canvas-tablet', 'canvas-mobile');
    }
    if (centerPanel) {
      centerPanel.classList.remove('canvas-desktop', 'canvas-desktop-like', 'canvas-tablet', 'canvas-mobile');
    }
    
    // Add mode class to canvas (affects all element previews inside)
    if (canvas) {
      canvas.classList.add('canvas-' + mode);
    }
  }
  
  function updateCanvasMode() {
    const width = getCanvasWidth();
    if (width === 0) return;
    
    const mode = determineMode(width);
    
    if (mode !== currentMode) {
      currentMode = mode;
      applyModeClasses(mode);
      console.log('Canvas mode:', mode, '(' + width + 'px)');
    }
  }
  
  function init() {
    // Initial detection
    updateCanvasMode();
    
    // Watch for resize events (debounced)
    let resizeTimeout;
    window.addEventListener('resize', function() {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(updateCanvasMode, 150);
    });
    
    // Also check when panels are toggled
    document.addEventListener('click', function(e) {
      // Give time for panel animations to complete
      setTimeout(updateCanvasMode, 300);
    });
    
    console.log('Canvas Responsive Detector initialized');
  }
  
  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
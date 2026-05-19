/**
 * =============================================================================
 * ELEMENTS.JS - Element Rendering Module
 * =============================================================================
 * 
 * This module provides access to the Elements namespace for element
 * rendering in the CMS. The actual Elements object is loaded from the
 * external /public/assets/js/elements.js file (loaded as a regular
 * script in HTML before this module runs).
 * 
 * Source: /Quill-Blade/public/assets/js/elements.js (global script)
 * 
 * Dependencies:
 *   - ../assets/js/elements.js must be loaded as a regular <script> tag
 *     BEFORE this module is imported
 * 
 * Public API (from Elements namespace):
 *   - Elements.formatText(text) - Format text with markdown-style formatting
 *   - Elements.renderElement(element) - Render an element to HTML
 *   - Elements.getButtonStyles(props) - Get button styling options
 *   - Elements.renderCenteredBanner(props) - Render centered banner element
 *   - Elements.renderSplitVisualLeft(props) - Render split visual (image left)
 *   - Elements.renderSplitVisualRight(props) - Render split visual (image right)
 *   - Elements.renderCenteredText(props) - Render centered text element
 *   - Elements.renderCenteredPhoto(props) - Render centered photo element
 *   - Elements.renderResponsiveImage(props) - Render responsive image element
 *   - Elements.renderCardGrid(props) - Render card grid element
 *   - Elements.renderTimeline(props) - Render timeline element
 *   - Elements.renderProgressTracker(props) - Render progress tracker element
 *   - Elements.renderSubscribeBanner(props) - Render subscribe banner element
 *   - Elements.renderNewsletterForm(props) - Render newsletter form element
 *   - Elements.renderContactForm(props) - Render contact form element
 *   - Elements.renderMailerLiteEmbed(props) - Render MailerLite embed element
 * 
 * Usage:
 *   This module expects Elements to be available as a global (defined by
 *   the external script). Access it via the global window.Elements or
 *   by referencing Elements directly in code that runs after scripts load.
 * 
 * =============================================================================
 */

// Elements is expected to be a global from the external script
// This module provides a clean access point
const Elements = window.Elements || {};

export { Elements };
/* ============================================
   CSS FOLDER README
   ============================================ */

/*
   ACTIVE CSS FILES (loaded via styles.css)
   ============================================

   styles.css imports all modular CSS files in load order.
   Each element type has its own dedicated CSS file with hardcoded colors.

   ---- IMPORT ORDER ----
   1. base.css           - Reset, typography, core layout
   2. elements/*.css     - Individual element styles
   3. mobile.css         - Responsive overrides (loaded last)
*/

/*
   === ELEMENT TO CSS MAPPING ===
   ============================================

CMS Element          | CSS File
    --------------------|-------------------------
    centered-banner     | _hero.css
    centered-text       | _centered-text.css
    centered-photo      | _images.css
    split-visual-left   | _split-visuals.css
    split-visual-right  | _split-visuals.css
    card-grid           | _cards.css
    timeline            | _timeline.css
    progress-tracker    | _progress.css
    subscribe-banner    | _subscribe.css
    contact-form        | _forms.css
    newsletter-form     | _forms.css
    spacer              | _spacer-divider.css
    divider             | _spacer-divider.css
    cta-button          | _cta-button.css
    mailerlite-embed    | _subscribe.css

   === FILE DESCRIPTIONS ===
   ===========================================

   styles.css (34 lines)
   -------------------
   Main import file - do not edit.
   Imports all modular CSS files in correct load order.

   base.css
   --------
   Reset & default styles:
   - CSS reset, box-sizing
   - Base typography (body, h1-h6, p, links)
   - Body backgrounds
   - Core layout classes (.main-content, .content-section)
   - Site overlay styles

   elements/_hero.css
   ------------------
   Hero/centered banner styling:
   - .centered-banner
   - .centered-banner-compact
   - Headings and subheadings
   - CTA button styles

   elements/_centered-text.css
   ---------------------------
   Centered text elements:
   - .centered-text
   - Content paragraphs
   - Signature/author line styling

   elements/_images.css
   --------------------
   Image elements:
   - .centered-photo (author headshot)
   - Responsive image containers

   elements/_split-visuals.css
   ---------------------------
   Split layout sections:
   - .split-visual-left
   - .split-visual-right
   - Image + text combinations
   - Labels and descriptions

   elements/_cards.css
   -------------------
   Card grid layouts:
   - .card-grid
   - Individual .card styles
   - Card titles and descriptions

   elements/_timeline.css
   ---------------------
   Historical timeline:
   - .timeline-section
   - .timeline-item
   - Year labels and event descriptions
   - Links to research pages

   elements/_progress.css
   ----------------------
   Book progress tracker:
   - .progress-tracker
   - Progress bar styling
   - Percentage display

elements/_subscribe.css
    ----------------------
    Newsletter signup:
    - .subscribe-banner
    - Subscribe form styling
    - .mailerlite-embed (MailerLite native form styling)

   elements/_forms.css
   ------------------
   Contact and newsletter forms:
   - .contact-form
   - .newsletter-form
   - Input fields, textareas
   - Submit buttons
   - Form validation styles

   elements/_navbar.css
   --------------------
   Navigation bar:
   - .navbar
   - .nav-links
   - Logo styling
   - Hamburger menu (mobile)
   - Active states

   elements/_footer.css
   --------------------
   Footer styling:
   - Footer container
   - Social media icons
   - Copyright text

   elements/_spacer-divider.css
   ----------------------------
   Spacing elements:
   - .spacer-element
   - .divider-element

   elements/_photo-gallery.css
   --------------------------
   Photo gallery grid:
   - Gallery container
   - Image thumbnails
   - Lightbox styles

   elements/_cta-button.css
   ------------------------
   Call-to-action buttons:
   - Button base styles
   - Hover states
   - Color variants

   elements/_content-section.css
   -----------------------------
   General content sections:
   - .content-section
   - Section padding and constraints

   elements/_page-navigation.css
   ---------------------------
   Page navigation (next/prev):
   - .page-navigation
   - Page number indicators

   mobile.css
   ----------
   Responsive overrides:
   - Mobile breakpoint styles
   - Stack layouts for split visuals
   - Hamburger menu functionality
   - Font size adjustments

   === PADDING-BASED CONSTRAINT SYSTEM ===
   ============================================

   Desktop (above 1000px): 35% padding = ~65% content
   Tablet (1000px - 500px):  20% padding = ~60% content
   Mobile (below 500px):      5% padding = ~90% content

   This system provides consistent content width across all elements.
*/

/* ============================================
   END OF README
   ============================================ */
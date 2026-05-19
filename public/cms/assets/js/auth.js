/**
 * =============================================================================
 * AUTH.JS - CMS Authentication Module
 * =============================================================================
 * 
 * This module handles all authentication-related functionality for the CMS,
 * including password hashing, login/logout, session management, and timeout
 * handling.
 * 
 * Dependencies:
 *   - None (standalone module)
 * 
 * Public API:
 *   - hashPassword(password) - Hash a password using SHA-256
 *   - CMS.checkAuth() - Check if user is currently authenticated
 *   - CMS.login() - Attempt to log in with credentials
 *   - CMS.setupSessionTimeout() - Set up session timeout timers
 *   - CMS.showSessionWarning() - Display session warning countdown
 *   - CMS.clearSessionWarning() - Clear session warning display
 *   - CMS.extendSession() - Manually extend session time
 *   - CMS.logout(reason) - Log out the current user
 *   - CMS.init() - Initialize auth system on page load
 * 
 * =============================================================================
 */

/**
 * Hash a password using SHA-256
 * 
 * Converts a plain text password into a SHA-256 hash for secure comparison
 * against stored password hashes in the config.
 * 
 * @param {string} password - The plain text password to hash
 * @returns {Promise<string>} A hexadecimal string representation of the hash
 * 
 * @example
 * const hashed = await hashPassword('myPassword');
 * console.log(hashed); // 'e3b0c44298fc1c149afbf4c8996fb924...'
 */
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * CMS Authentication Object
 * 
 * Main namespace for all CMS authentication and session management functionality.
 * Handles login state, session timeouts, and user activity tracking.
 */
const CMS = {
  /**
   * Configuration object loaded from config.json
   * @type {Object|null}
   */
  config: null,
  
  /**
   * Path to the configuration JSON file
   * @type {string}
   */
  configPath: '../assets/data/config.json',
  
  /**
   * Whether the current user is authenticated
   * @type {boolean}
   */
  isAuthenticated: false,
  
  /**
   * Number of failed login attempts in current session
   * @type {number}
   */
  loginAttempts: 0,
  
  /**
   * Whether login is currently locked due to too many failed attempts
   * @type {boolean}
   */
  loginLocked: false,
  
  /**
   * Timestamp when lockout will expire (if locked)
   * @type {number|null}
   */
  lockoutEndTime: null,

  /**
   * Check if user is currently authenticated via sessionStorage
   * 
   * Looks for the 'cms_auth' key in sessionStorage to determine if a valid
   * login session exists. Does not verify session activity timeout.
   * 
   * @returns {boolean} True if authenticated, false otherwise
   * 
   * @example
   * if (CMS.checkAuth()) {
   *   console.log('User is logged in');
   * }
   */
  checkAuth() {
    return sessionStorage.getItem('cms_auth') === 'true';
  },

  /**
   * Attempt to log in with username and password
   * 
   * Fetches config.json, extracts stored credentials, hashes the input password,
   * and compares against stored values. Handles rate limiting and account locking
   * after 10 failed attempts.
   * 
   * Flow:
   * 1. Check if account is locked (too many failed attempts)
   * 2. Fetch config.json to get stored credentials
   * 3. Hash input password using SHA-256
   * 4. Compare username and password hash
   * 5. On success: clear attempts, set session, show editor
   * 6. On failure: increment attempts, optionally lock account
   * 
   * @returns {Promise<void>}
   * 
   * @example
   * // Called from login form submit handler
   * await CMS.login();
   */
  async login() {
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');

    // Check if account is currently locked due to too many failed attempts
    if (this.loginLocked) {
      const remaining = Math.ceil((this.lockoutEndTime - Date.now()) / 1000);
      errorEl.textContent = `Too many attempts. Try again in ${remaining} seconds.`;
      errorEl.style.display = 'block';
      return;
    }

    // Verify Turnstile token exists (bot protection)
    const turnstileInput = document.querySelector('#cms-turnstile input[name="cf-turnstile-response"]');
    const turnstileToken = turnstileInput?.value;
    if (!turnstileToken) {
      errorEl.textContent = 'Please complete the security check.';
      errorEl.style.display = 'block';
      return;
    }

    try {
      console.log('CMS: Attempting to fetch config from:', this.configPath);
      const response = await fetch(this.configPath);
      console.log('CMS: Config fetch response:', response.status, response.statusText);
      
      // Handle config file not found
      if (!response.ok) {
        console.error('CMS: Config fetch failed with status:', response.status);
        throw new Error('Config not found');
      }
      
      // Load and parse the configuration
      this.config = await response.json();
      console.log('CMS: Config loaded successfully');

      // Extract credentials from config (with defaults if not set)
      const storedUsername = this.config.security?.cms?.username || 'admin';
      const storedPassword = this.config.security?.cms?.password || 'CHANGE_ME';

      console.log('CMS: Stored username:', storedUsername);
      console.log('CMS: Stored password hash:', storedPassword);
      console.log('CMS: Input username:', username);

      // Hash the input password for comparison
      const inputHash = await hashPassword(password);
      console.log('CMS: Input password hash:', inputHash);

      // Verify credentials match
      if (username === storedUsername && inputHash === storedPassword) {
        console.log('CMS: Login SUCCESS');
        this.loginAttempts = 0;
        
        // Store authentication in sessionStorage
        sessionStorage.setItem('cms_auth', 'true');
        sessionStorage.setItem('cms_activity', Date.now().toString());
        
        // Show the main editor and hide login overlay
        document.getElementById('login-overlay').style.display = 'none';
        document.getElementById('main-editor').style.display = 'block';
        
        this.isAuthenticated = true;
        
        // Initialize the editor and session timeout
        this.loadEditor();
        this.setupSessionTimeout();
      } else {
        console.log('CMS: Login FAILED - username or password mismatch');
        this.loginAttempts++;
        
        // Lock account after 10 failed attempts for 5 minutes
        if (this.loginAttempts >= 10) {
          this.loginLocked = true;
          this.lockoutEndTime = Date.now() + (5 * 60 * 1000); // 5 minutes
          localStorage.setItem('cms_lockout', JSON.stringify({
            attempts: this.loginAttempts,
            endTime: this.lockoutEndTime
          }));
          errorEl.textContent = 'Too many failed attempts. Locked for 5 minutes.';
        } else {
          errorEl.textContent = `Invalid username or password (${10 - this.loginAttempts} attempts remaining)`;
        }
        errorEl.style.display = 'block';
      }
    } catch (e) {
      console.error('CMS: Error during login:', e.message);
      errorEl.textContent = 'Error loading configuration: ' + e.message;
      errorEl.display = 'block';
    }
  },

  /**
   * Set up session timeout and activity tracking
   * 
   * Creates timers that automatically log out the user after 90 minutes of
   * inactivity. Also sets a warning timer at 85 minutes to show a countdown
   * and allow the user to extend their session.
   * 
   * Timer Configuration:
   * - Session timeout: 90 minutes (5400000ms)
   * - Warning display: 85 minutes (5100000ms) - 5 minutes before timeout
   * 
   * Activity Events:
   * - mousemove: Any mouse movement
   * - keypress: Any keyboard input
   * - click: Any click event
   * 
   * @returns {void}
   * 
   * @example
   * // Called after successful login
   * CMS.setupSessionTimeout();
   */
  setupSessionTimeout() {
    // Prevent duplicate listener attachment
    if (this._sessionListenersAttached) return;
    
    const timeoutMs = 90 * 60 * 1000; // 90 minutes
    const warningMs = 85 * 60 * 1000; // 85 minutes (5 min countdown)
    
    // Create timeout timer - logs out user after 90 min of inactivity
    this._sessionTimeout = setTimeout(() => {
      if (this.isAuthenticated) {
        console.log('CMS: Session timed out due to inactivity');
        this.logout('timeout');
      }
    }, timeoutMs);
    
    // Create warning timer - shows countdown at 85 min mark
    this._sessionWarning = setTimeout(() => {
      if (this.isAuthenticated) {
        this.showSessionWarning();
      }
    }, warningMs);
    
    // Activity handler - resets both timers on user activity
    // Only processes if user is authenticated
    this._activityHandler = () => {
      if (!this.isAuthenticated) return;
      
      // Clear existing timers
      clearTimeout(this._sessionTimeout);
      clearTimeout(this._sessionWarning);
      
      // Update activity timestamp
      sessionStorage.setItem('cms_activity', Date.now().toString());
      console.log('CMS: Activity detected, resetting timer');
      
      // Clear any warning UI
      this.clearSessionWarning();
      
      // Create new timers
      this._sessionTimeout = setTimeout(() => {
        if (this.isAuthenticated) {
          console.log('CMS: Session timed out due to inactivity');
          this.logout('timeout');
        }
      }, timeoutMs);
      
      this._sessionWarning = setTimeout(() => {
        if (this.isAuthenticated) {
          this.showSessionWarning();
        }
      }, warningMs);
    };
    
    // Attach activity event listeners
    document.addEventListener('mousemove', this._activityHandler);
    document.addEventListener('keypress', this._activityHandler);
    document.addEventListener('click', this._activityHandler);
    this._sessionListenersAttached = true;
    
    console.log('CMS: Session timeout set for', timeoutMs / 1000, 'seconds');
    console.log('CMS: Activity handlers attached - mousemove, keypress, click');
  },

  /**
   * Display session warning with countdown timer
   * 
   * Shows a warning in the toolbar status area with a 5-minute countdown.
   * Provides a "Stay Logged In" button to extend the session.
   * 
   * Visual:
   * - Adds 'session-warning-active' class to status element
   * - Shows countdown in format "M:SS" (e.g., "4:59")
   * - Includes button to extend session
   * 
   * @returns {void}
   * 
   * @example
   * // Called automatically at 85 minutes of inactivity
   * CMS.showSessionWarning();
   */
  showSessionWarning() {
    // Only show if user is authenticated
    if (!this.isAuthenticated) return;
    
    // Get the status element in toolbar
    const status = document.getElementById('status');
    if (!status) return;
    
    // Clear any existing countdown interval
    if (this._warningCountdown) {
      clearInterval(this._warningCountdown);
    }
    
    // Create warning HTML with countdown
    let remainingSeconds = 5 * 60; // 5 minutes
    const updateCountdown = () => {
      const mins = Math.floor(remainingSeconds / 60);
      const secs = remainingSeconds % 60;
      const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;
      status.innerHTML = `<span class="session-warning">⚠️ Session: ${timeStr} | <button onclick="CMS.extendSession()">Stay Logged In</button></span>`;
      remainingSeconds--;
    };
    
    // Initial display
    updateCountdown();
    
    // Start countdown interval (updates every second)
    this._warningCountdown = setInterval(() => {
      if (remainingSeconds < 0) {
        clearInterval(this._warningCountdown);
        this._warningCountdown = null;
        return;
      }
      updateCountdown();
    }, 1000);
    
    status.className = 'toolbar-status session-warning-active';
    
    console.log('CMS: Session warning shown (5 sec remaining)');
  },

  /**
   * Clear session warning display
   * 
   * Removes the countdown interval, clears the toolbar status text,
   * and resets the status element class.
   * 
   * @returns {void}
   * 
   * @example
   * // Called when user extends session or logs out
   * CMS.clearSessionWarning();
   */
  clearSessionWarning() {
    // Clear countdown interval
    if (this._warningCountdown) {
      clearInterval(this._warningCountdown);
      this._warningCountdown = null;
    }
    
    const status = document.getElementById('status');
    if (status) {
      status.innerHTML = 'Ready';
      status.className = 'toolbar-status';
    }
  },

  /**
   * Extend the session by resetting timeout timers
   * 
   * Called when user clicks "Stay Logged In" button. Clears existing timers
   * and creates new 90-minute timeout and 85-minute warning timers.
   * 
   * @returns {void}
   * 
   * @example
   * // Called from "Stay Logged In" button in warning
   * CMS.extendSession();
   */
  extendSession() {
    if (!this.isAuthenticated) return;
    
    // Clear existing timers
    clearTimeout(this._sessionTimeout);
    clearTimeout(this._sessionWarning);
    
    const timeoutMs = 90 * 60 * 1000; // 90 minutes
    const warningMs = 85 * 60 * 1000; // 85 minutes (5 min countdown)
    
    // Reset activity timestamp
    sessionStorage.setItem('cms_activity', Date.now().toString());
    
    // Create new timeout timer
    this._sessionTimeout = setTimeout(() => {
      if (this.isAuthenticated) {
        console.log('CMS: Session timed out due to inactivity');
        this.logout('timeout');
      }
    }, timeoutMs);
    
    // Create new warning timer
    this._sessionWarning = setTimeout(() => {
      if (this.isAuthenticated) {
        this.showSessionWarning();
      }
    }, warningMs);
    
    // Clear warning UI
    this.clearSessionWarning();
    
    console.log('CMS: Session extended by user');
  },

  /**
   * Log out the current user
   * 
   * Clears all session data, removes event listeners, resets timers,
   * and returns to the login screen. Called on manual logout, session
   * timeout, or activity timeout.
   * 
   * @param {string} [reason='manual'] - Reason for logout: 'manual' or 'timeout'
   * 
   * Cleanup Actions:
   * - Clears session timeout and warning timers
   * - Removes activity event listeners
   * - Clears sessionStorage and localStorage
   * - Resets login attempt counters
   * - Hides editor, shows login overlay
   * 
   * @example
   * // Manual logout
   * CMS.logout();
   * 
   * // Session timed out
   * CMS.logout('timeout');
   */
  logout(reason = 'manual') {
    console.log('CMS: Logging out, reason:', reason);
    
    // Clear timers
    if (this._sessionTimeout) {
      clearTimeout(this._sessionTimeout);
      this._sessionTimeout = null;
    }
    if (this._sessionWarning) {
      clearTimeout(this._sessionWarning);
      this._sessionWarning = null;
    }
    
    // Clear any warning UI
    this.clearSessionWarning();
    
    // Remove event listeners (defense in depth)
    if (this._activityHandler) {
      document.removeEventListener('mousemove', this._activityHandler);
      document.removeEventListener('keypress', this._activityHandler);
      document.removeEventListener('click', this._activityHandler);
      this._activityHandler = null;
    }
    
    // Clear storage
    sessionStorage.removeItem('cms_auth');
    sessionStorage.removeItem('cms_activity');
    localStorage.removeItem('cms_lockout');
    this.loginAttempts = 0;
    this.loginLocked = false;
    this.lockoutEndTime = null;
    this._sessionListenersAttached = false;
    
    // Show alert if timeout due to inactivity
    if (reason === 'timeout') {
      alert('Session timed out due to 90 minutes of inactivity. Please log in again.');
    }
    
    // Return to login screen
    document.getElementById('main-editor').style.display = 'none';
    document.getElementById('login-overlay').style.display = 'flex';
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    document.getElementById('login-error').style.display = 'none';
    this.isAuthenticated = false;
    this.config = null;

    // Initialize Turnstile for login page
    if (window.Turnstile && typeof window.Turnstile.init === 'function') {
      window.Turnstile.init();
    }
  },

  /**
   * Initialize the CMS on page load
   * 
   * Checks for existing authentication on page load. If authenticated,
   * verifies session hasn't expired (60 second activity check) and
   * resumes the editor. If not authenticated, sets up the login screen
   * and handles any existing lockout state.
   * 
   * Initialization Flow:
   * 1. Check if already authenticated via sessionStorage
   * 2. If authenticated, verify activity timeout (60 seconds)
   * 3. If valid session, load editor directly
   * 4. If not authenticated, check for existing lockout
   * 5. Set up login form
   * 
   * @returns {Promise<void>}
   * 
   * @example
   * // Automatically called on page load (see index.js)
   * await CMS.init();
   */
  async init() {
    const authCheck = this.checkAuth();
    console.log('CMS: Auth check:', authCheck);
    
    // Check for existing valid session
    if (authCheck) {
      const activityTime = parseInt(sessionStorage.getItem('cms_activity') || '0');
      const timeSinceActivity = activityTime ? Date.now() - activityTime : 0;
      
      console.log('CMS: Time since activity:', Math.round(timeSinceActivity / 1000 / 60), 'minutes');
      
      // Logout if no activity for 60 seconds
      if (activityTime && timeSinceActivity > 60 * 1000) {
        console.log('CMS: Session expired (no activity for 60 seconds)');
        this.logout('timeout');
        return;
      }
      
      // Show editor directly
      document.getElementById('login-overlay').style.display = 'none';
      document.getElementById('main-editor').style.display = 'block';
      this.isAuthenticated = true;
      await this.loadEditor();
      this.setupSessionTimeout();
      return;
    }

    // Check for existing lockout in localStorage
    const lockout = localStorage.getItem('cms_lockout');
    if (lockout) {
      const lockoutData = JSON.parse(lockout);
      if (lockoutData.endTime > Date.now()) {
        // Still locked - restore lockout state
        this.loginLocked = true;
        this.lockoutEndTime = lockoutData.endTime;
        
        // Poll until lockout expires
        const checkInterval = setInterval(() => {
          if (Date.now() >= this.lockoutEndTime) {
            this.loginLocked = false;
            this.lockoutEndTime = null;
            localStorage.removeItem('cms_lockout');
            clearInterval(checkInterval);
          }
        }, 1000);
      } else {
        // Lockout expired - clear it
        localStorage.removeItem('cms_lockout');
      }
    }

    console.log('CMS: Please log in to access editor');

    // Initialize Turnstile for login page (with retry for script loading)
    this.initTurnstileLogin();
  },

  /**
   * Initialize Turnstile widget on login page with retry
   */
  initTurnstileLogin() {
    const tryInit = () => {
      if (window.Turnstile && typeof window.Turnstile.init === 'function') {
        window.Turnstile.init();
      } else if (window.turnstile) {
        // Alternative check for Turnstile API
        if (typeof window.turnstile.render === 'function') {
          const container = document.getElementById('cms-turnstile');
          if (container) {
            window.turnstile.render(container, {
              sitekey: '0x4AAAAAADIK_lPTl7aJ1ylS',
              theme: 'light'
            });
          }
        }
      } else {
        // Retry after 100ms if not loaded yet
        setTimeout(tryInit, 100);
      }
    };
    // Start trying after a small delay to ensure script is loaded
    setTimeout(tryInit, 500);
  },

  /**
   * Load the editor interface with current configuration
   * 
   * Loads config if not already loaded, then applies all site settings
   * including navigation, page content, elements, and footer.
   * 
   * @returns {Promise<void>}
   * 
   * @example
   * // Called after successful login
   * await CMS.loadEditor();
   */
  async loadEditor() {
    // Load config if not already loaded
    if (!this.config) {
      try {
        const response = await fetch(this.configPath);
        if (!response.ok) throw new Error('Config not found');
        this.config = await response.json();
      } catch (e) {
        console.warn('CMS: Using static content (config not found)');
      }
    }
    
    // Apply all site settings to the preview
    this.applySiteSettings();
    this.applyNav();
    this.applyPageContent();
    this.applyPageElements();
    this.applyFooterContent();
  }
};

export { CMS, hashPassword };
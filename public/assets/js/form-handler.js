/**
 * =============================================================================
 * FORM-HANDLER.JS - Form API Module
 * =============================================================================
 * 
 * Handles form submission to the Cloudflare Worker API.
 * Manages endpoints and response handling for all form types.
 * 
 * Configuration:
 *   - API_ENDPOINTS - Worker API URLs for each form type
 *   - FormHandler.submit() - Submits form data to worker
 * 
 * Endpoints:
 *   - contact → /api/contact (sends email via Resend)
 *   - subscribe → /api/subscribe (adds to MailerLite)
 *   - newsletter → /api/subscribe (same as subscribe)
 * 
 * Dependencies: None (standalone)
 * Used by: forms.js (imports and uses)
 * 
 * =============================================================================
 */

/**
 * API Endpoints for form submissions
 *
 * These URLs point to your Cloudflare Worker which handles
 * the actual form processing (MailerLite, Resend, etc.)
 *
 * IMPORTANT: UPDATE THESE - Replace 'your-worker' and 'your-account'
 * with your actual Cloudflare Worker details.
 * Format: https://[your-worker].[your-account].workers.dev/api/[endpoint]
 */
const API_ENDPOINTS = {
  // UPDATE THIS: Replace with your worker URL (e.g., https://qbworker.yourname.workers.dev/api/contact)
  contact: 'https://your-worker.your-account.workers.dev/api/contact',
  // UPDATE THIS: Replace with your worker URL
  subscribe: 'https://your-worker.your-account.workers.dev/api/subscribe',
  // UPDATE THIS: Replace with your worker URL
  newsletter: 'https://your-worker.your-account.workers.dev/api/subscribe'
};

/**
 * Form Submission Handler
 * 
 * Submits form data to the appropriate Worker endpoint.
 * Handles request/response processing and error handling.
 * 
 * @param {string} formType - Type of form ('contact', 'subscribe', 'newsletter')
 * @param {Object} data - Form data as key-value pairs
 * @returns {Promise<Object>} Response from worker API
 * @throws {Error} If submission fails or returns error
 * 
 * @example
 * try {
 *   const result = await FormHandler.submit('contact', { name: 'John', email: 'john@example.com', message: 'Hello' });
 *   console.log('Success:', result);
 * } catch (error) {
 *   console.error('Failed:', error.message);
 * }
 */
const FormHandler = {
  async submit(formType, data) {
    // Get endpoint for this form type
    const endpoint = API_ENDPOINTS[formType] || API_ENDPOINTS.contact;

    // Prepare form data
    const formData = { ...data };

    // Set up request headers
    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded'
    };

    // Send POST request to worker
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: headers,
      body: new URLSearchParams(formData).toString()
    });

    // Parse JSON response
    const result = await response.json();

    // Check for API-level errors
    if (!result.success) {
      throw new Error(result.message || 'Submission failed');
    }

    return result;
  }
};

// Export to window (works in both module and regular script contexts)
if (typeof window !== 'undefined') {
  window.API_ENDPOINTS = API_ENDPOINTS;
  window.FormHandler = FormHandler;
}
/**
 * Sadar Body - Error Handler Utility
 * Centralized error handling with user-friendly messages
 */

const logger = require('./logger');
const { ERROR_TYPES } = require('../config/constants');

// User-friendly error messages
const userFriendlyMessages = {
  [ERROR_TYPES.AI_ERROR]:
    '🤖 Maaf, AI sedang sibuk. Coba lagi dalam beberapa detik ya!',
  [ERROR_TYPES.SHEETS_ERROR]: '📊 Gagal menyimpan data. Coba lagi ya!',
  [ERROR_TYPES.WHATSAPP_ERROR]: '📱 Ada masalah koneksi. Mohon tunggu sebentar.',
  [ERROR_TYPES.PARSE_ERROR]:
    '❓ Tidak bisa memproses input. Coba format yang berbeda ya!',
  [ERROR_TYPES.VALIDATION_ERROR]: '⚠️ Input tidak valid. Cek lagi ya!',
  [ERROR_TYPES.RATE_LIMIT]:
    '⏳ Terlalu banyak request. Tunggu sebentar ya!',
};

/**
 * Handle error and return user-friendly message
 * @param {Error} error - Error object
 * @param {string} type - Error type
 * @returns {string} User-friendly error message
 */
function handleError(error, type = ERROR_TYPES.AI_ERROR) {
  // Log the error
  logger.error(`[${type}] ${error.message}`, { stack: error.stack });

  // Track error for monitoring
  trackError(error, type);

  // Return user-friendly message
  return userFriendlyMessages[type] || '❌ Terjadi kesalahan. Coba lagi ya!';
}

/**
 * Track error for monitoring/analytics
 * @param {Error} error - Error object
 * @param {string} type - Error type
 */
function trackError(error, type) {
  const errorLog = {
    timestamp: new Date().toISOString(),
    type,
    message: error.message,
    stack: error.stack,
    // Add more context as needed
  };

  // For production: send to monitoring service (Sentry, etc.)
  // For now: just log
  logger.debug('Error tracked:', JSON.stringify(errorLog));
}

/**
 * Create custom error with type
 * @param {string} message - Error message
 * @param {string} type - Error type
 * @returns {Error} Custom error
 */
function createError(message, type = ERROR_TYPES.AI_ERROR) {
  const error = new Error(message);
  error.type = type;
  return error;
}

/**
 * Check if error is retryable
 * @param {Error} error - Error object
 * @returns {boolean} Is retryable
 */
function isRetryable(error) {
  const retryableTypes = [
    ERROR_TYPES.AI_ERROR,
    ERROR_TYPES.SHEETS_ERROR,
    ERROR_TYPES.RATE_LIMIT,
  ];

  return retryableTypes.includes(error.type);
}

/**
 * Wrap async function with error handling
 * @param {Function} fn - Async function
 * @param {string} errorType - Default error type
 * @returns {Function} Wrapped function
 */
function withErrorHandling(fn, errorType = ERROR_TYPES.AI_ERROR) {
  return async (...args) => {
    try {
      return await fn(...args);
    } catch (error) {
      return {
        success: false,
        error: handleError(error, error.type || errorType),
      };
    }
  };
}

module.exports = {
  handleError,
  trackError,
  createError,
  isRetryable,
  withErrorHandling,
  ERROR_TYPES,
};

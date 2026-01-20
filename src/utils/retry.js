/**
 * Sadar Body - Retry Utility
 * Exponential backoff retry mechanism
 */

const logger = require('./logger');

/**
 * Retry a function with exponential backoff
 * @param {Function} fn - Async function to retry
 * @param {number} maxAttempts - Maximum retry attempts
 * @param {number} initialDelay - Initial delay in ms
 * @returns {Promise} Result of the function
 */
async function retry(fn, maxAttempts = 3, initialDelay = 1000) {
  let lastError;
  let delay = initialDelay;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt === maxAttempts) {
        logger.error(`All ${maxAttempts} retry attempts failed`);
        throw error;
      }

      logger.warn(
        `Attempt ${attempt}/${maxAttempts} failed, retrying in ${delay}ms...`
      );
      
      await sleep(delay);
      delay *= 2; // Exponential backoff
    }
  }

  throw lastError;
}

/**
 * Sleep for specified milliseconds
 * @param {number} ms - Milliseconds to sleep
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry with custom condition
 * @param {Function} fn - Async function to retry
 * @param {Function} shouldRetry - Function to determine if should retry
 * @param {number} maxAttempts - Maximum retry attempts
 * @param {number} delay - Delay between retries
 */
async function retryWithCondition(fn, shouldRetry, maxAttempts = 3, delay = 1000) {
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await fn();
      return result;
    } catch (error) {
      lastError = error;

      if (attempt === maxAttempts || !shouldRetry(error)) {
        throw error;
      }

      logger.warn(`Retry attempt ${attempt}/${maxAttempts}`);
      await sleep(delay);
    }
  }

  throw lastError;
}

module.exports = { retry, sleep, retryWithCondition };

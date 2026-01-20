/**
 * Sadar Body - State Manager
 * Manages user conversation states and pending data
 */

const logger = require('../utils/logger');
const { USER_STATES } = require('../config/constants');

class StateManager {
  constructor() {
    this.userStates = new Map();
    this.stateTimeout = 5 * 60 * 1000; // 5 minutes timeout
  }

  /**
   * Get user state
   * @param {string} userId - User ID
   * @returns {Object} User state
   */
  getState(userId) {
    const state = this.userStates.get(userId);

    // Check if state has expired
    if (state && Date.now() - state.timestamp > this.stateTimeout) {
      this.clearState(userId);
      return this.getDefaultState();
    }

    return state || this.getDefaultState();
  }

  /**
   * Get default state
   * @returns {Object} Default state
   */
  getDefaultState() {
    return {
      state: USER_STATES.IDLE,
      context: {},
      timestamp: Date.now(),
    };
  }

  /**
   * Set user state
   * @param {string} userId - User ID
   * @param {string} state - State name
   * @param {Object} context - Additional context
   */
  setState(userId, state, context = {}) {
    const currentState = this.getState(userId);

    this.userStates.set(userId, {
      state,
      context: { ...currentState.context, ...context },
      timestamp: Date.now(),
    });

    logger.debug(`State set for ${userId}: ${state}`);
  }

  /**
   * Clear user state
   * @param {string} userId - User ID
   */
  clearState(userId) {
    this.userStates.delete(userId);
    logger.debug(`State cleared for ${userId}`);
  }

  /**
   * Set pending data (e.g., nutrition data before logging)
   * @param {string} userId - User ID
   * @param {Object} data - Pending data
   */
  setPendingData(userId, data) {
    const current = this.getState(userId);
    this.setState(userId, USER_STATES.AWAITING_CONFIRMATION, {
      ...current.context,
      pendingData: data,
    });
  }

  /**
   * Get pending data
   * @param {string} userId - User ID
   * @returns {Object|null} Pending data
   */
  getPendingData(userId) {
    const state = this.getState(userId);
    return state.context.pendingData || null;
  }

  /**
   * Clear pending data
   * @param {string} userId - User ID
   */
  clearPendingData(userId) {
    const current = this.getState(userId);
    delete current.context.pendingData;
    this.setState(userId, USER_STATES.IDLE, current.context);
  }

  /**
   * Check if user is in specific state
   * @param {string} userId - User ID
   * @param {string} state - State to check
   * @returns {boolean} Is in state
   */
  isInState(userId, state) {
    return this.getState(userId).state === state;
  }

  /**
   * Check if user has pending data
   * @param {string} userId - User ID
   * @returns {boolean} Has pending data
   */
  hasPendingData(userId) {
    return this.getPendingData(userId) !== null;
  }

  /**
   * Set conversation context
   * @param {string} userId - User ID
   * @param {string} key - Context key
   * @param {*} value - Context value
   */
  setContext(userId, key, value) {
    const current = this.getState(userId);
    this.setState(userId, current.state, {
      ...current.context,
      [key]: value,
    });
  }

  /**
   * Get conversation context
   * @param {string} userId - User ID
   * @param {string} key - Context key
   * @returns {*} Context value
   */
  getContext(userId, key) {
    return this.getState(userId).context[key];
  }

  /**
   * Clean up expired states
   */
  cleanupExpiredStates() {
    const now = Date.now();
    let cleaned = 0;

    for (const [userId, state] of this.userStates.entries()) {
      if (now - state.timestamp > this.stateTimeout) {
        this.userStates.delete(userId);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      logger.debug(`Cleaned up ${cleaned} expired states`);
    }
  }

  /**
   * Get all active users count
   * @returns {number} Active users count
   */
  getActiveUsersCount() {
    return this.userStates.size;
  }
}

// Export singleton instance
module.exports = new StateManager();

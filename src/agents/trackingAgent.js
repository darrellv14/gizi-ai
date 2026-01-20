/**
 * Sadar Body - Tracking Agent
 * Manages meal logging and daily/progress tracking
 */

const sheetsService = require('../services/sheetsService');
const { env } = require('../config/env');
const { MEAL_TYPES } = require('../config/constants');
const { formatLogConfirmation, formatTodaySummary, formatNoData } = require('../utils/formatter');
const logger = require('../utils/logger');

class TrackingAgent {
  constructor() {
    this.name = 'TrackingAgent';
  }

  /**
   * Log a meal to Google Sheets
   * @param {string} userId - User ID
   * @param {Object} nutritionData - Nutrition data from analysis
   * @param {string} mealType - Optional meal type override
   * @returns {Promise<Object>} Log result
   */
  async logMeal(userId, nutritionData, mealType = null) {
    try {
      // Auto-detect meal type based on time if not specified
      if (!mealType) {
        mealType = this.detectMealType();
      }

      // Prepare log entry
      const logEntry = {
        userId,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: env.timezone,
        }),
        mealType,
        foods: nutritionData.foods.map((f) => f.name).join(', '),
        calories: nutritionData.total.calories,
        protein: nutritionData.total.protein,
        carbs: nutritionData.total.carbs,
        fat: nutritionData.total.fat,
        healthScore: nutritionData.healthScore || 5,
        rawData: nutritionData,
      };

      // Save to Google Sheets
      const savedEntry = await sheetsService.logMeal(logEntry);

      logger.info(`Meal logged for ${userId}: ${logEntry.calories} kkal`);

      return {
        success: true,
        entry: savedEntry,
        message: formatLogConfirmation(savedEntry),
      };
    } catch (error) {
      logger.error('Failed to log meal:', error);
      return {
        success: false,
        error: 'Gagal menyimpan log makanan',
        message: '❌ Maaf, gagal menyimpan log. Coba lagi ya!',
      };
    }
  }

  /**
   * Detect meal type based on current time
   * @returns {string} Meal type
   */
  detectMealType() {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 10) return MEAL_TYPES.BREAKFAST;
    if (hour >= 10 && hour < 14) return MEAL_TYPES.LUNCH;
    if (hour >= 14 && hour < 18) return MEAL_TYPES.SNACK;
    if (hour >= 18 && hour < 22) return MEAL_TYPES.DINNER;
    return MEAL_TYPES.MIDNIGHT_SNACK;
  }

  /**
   * Get today's summary for a user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Today's summary
   */
  async getTodaySummary(userId) {
    try {
      // Get today's logs
      const logs = await sheetsService.getTodayLogs(userId);

      if (logs.length === 0) {
        return {
          success: true,
          hasData: false,
          message: formatNoData('today'),
        };
      }

      // Calculate totals
      const totals = this.calculateTotals(logs);

      // Get user targets
      const targets = await this.getUserTargets(userId);

      // Calculate remaining
      const remaining = {
        calories: targets.calories - totals.calories,
        protein: targets.protein - totals.protein,
        carbs: targets.carbs - totals.carbs,
        fat: targets.fat - totals.fat,
      };

      logger.info(`Today's summary for ${userId}: ${totals.calories}/${targets.calories} kkal`);

      return {
        success: true,
        hasData: true,
        logs,
        totals,
        targets,
        remaining,
        message: formatTodaySummary(logs, totals, targets),
      };
    } catch (error) {
      logger.error('Failed to get today summary:', error);
      return {
        success: false,
        error: 'Gagal mengambil data hari ini',
        message: '❌ Maaf, gagal mengambil data. Coba lagi ya!',
      };
    }
  }

  /**
   * Get user's nutrition targets
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User targets
   */
  async getUserTargets(userId) {
    try {
      const user = await sheetsService.getOrCreateUser(userId);

      return {
        calories: user.targetCalories || env.defaults.calories,
        protein: user.targetProtein || env.defaults.protein,
        carbs: user.targetCarbs || env.defaults.carbs,
        fat: user.targetFat || env.defaults.fat,
      };
    } catch (error) {
      logger.error('Failed to get user targets:', error);
      return env.defaults;
    }
  }

  /**
   * Update user's nutrition targets
   * @param {string} userId - User ID
   * @param {Object} targets - New targets
   * @returns {Promise<Object>} Update result
   */
  async updateUserTargets(userId, targets) {
    try {
      await sheetsService.updateUserTargets(userId, {
        targetCalories: targets.calories,
        targetProtein: targets.protein,
        targetCarbs: targets.carbs,
        targetFat: targets.fat,
      });

      logger.info(`Updated targets for ${userId}`);

      return {
        success: true,
        message: `✅ Target berhasil diupdate!\n\n🎯 *Target Harian Baru:*\n🔥 Kalori: ${targets.calories} kkal\n💪 Protein: ${targets.protein}g\n🍚 Karbo: ${targets.carbs}g\n🧈 Lemak: ${targets.fat}g`,
      };
    } catch (error) {
      logger.error('Failed to update targets:', error);
      return {
        success: false,
        message: '❌ Gagal mengupdate target. Coba lagi ya!',
      };
    }
  }

  /**
   * Calculate totals from logs
   * @param {Array} logs - Meal logs
   * @returns {Object} Totals
   */
  calculateTotals(logs) {
    return logs.reduce(
      (acc, log) => ({
        calories: acc.calories + (parseFloat(log.calories) || 0),
        protein: acc.protein + (parseFloat(log.protein) || 0),
        carbs: acc.carbs + (parseFloat(log.carbs) || 0),
        fat: acc.fat + (parseFloat(log.fat) || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }

  /**
   * Get progress percentage
   * @param {Object} totals - Current totals
   * @param {Object} targets - Targets
   * @returns {Object} Progress percentages
   */
  getProgressPercentages(totals, targets) {
    return {
      calories: Math.round((totals.calories / targets.calories) * 100),
      protein: Math.round((totals.protein / targets.protein) * 100),
      carbs: Math.round((totals.carbs / targets.carbs) * 100),
      fat: Math.round((totals.fat / targets.fat) * 100),
    };
  }
}

// Export singleton instance
module.exports = new TrackingAgent();

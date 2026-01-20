/**
 * Sadar Body - Food Analysis Agent
 * Analyzes food from photos or text descriptions
 */

const geminiService = require('../services/geminiService');
const imageService = require('../services/imageService');
const prompts = require('../prompts/templates');
const { parseFoodAnalysis } = require('../utils/parser');
const { formatFoodAnalysis } = require('../utils/formatter');
const logger = require('../utils/logger');

class FoodAnalysisAgent {
  constructor() {
    this.name = 'FoodAnalysisAgent';
  }

  /**
   * Analyze food from photo
   * @param {Buffer} imageBuffer - Image data
   * @param {Object} userContext - User context
   * @returns {Promise<Object>} Analysis result
   */
  async analyzePhoto(imageBuffer, userContext = {}) {
    try {
      logger.info('Analyzing food photo...');

      // Optimize image for API
      const optimizedImage = await imageService.optimizeForAnalysis(imageBuffer);

      // Call Gemini with vision prompt
      const rawResponse = await geminiService.analyzeImage(
        optimizedImage,
        prompts.foodPhotoAnalysis
      );

      // Parse the response
      let result = parseFoodAnalysis(rawResponse);

      if (result.success) {
        logger.info(`Food analysis successful: ${result.data.foods.length} items detected`);
      } else {
        logger.info('Food analysis parsing failed, attempting repair', { raw: rawResponse });

        // Attempt a repair pass if JSON is malformed
        const repaired = await this.repairFoodAnalysisFromPhoto(rawResponse);
        if (repaired.success) {
          logger.info('Food photo analysis repaired successfully');
          result = repaired;
        } else {
          logger.warn('Food photo analysis repair failed', { raw: rawResponse });
        }
      }

      return result;
    } catch (error) {
      logger.error('Food photo analysis error:', error);
      return {
        success: false,
        error: 'Gagal menganalisis foto makanan',
        raw: error.message,
      };
    }
  }

  /**
   * Analyze food from text description
   * @param {string} description - Food description
   * @param {Object} userContext - User context
   * @returns {Promise<Object>} Analysis result
   */
  async analyzeText(description, userContext = {}) {
    try {
      logger.info(`Analyzing food text: "${description.substring(0, 50)}..."`);

      // Build prompt with description
      const prompt = prompts.foodTextAnalysis(description);

      // Call Gemini
      const rawResponse = await geminiService.generateText(prompt);

      // Parse the response
      let result = parseFoodAnalysis(rawResponse);

      if (result.success) {
        logger.info(`Food text analysis successful: ${result.data.foods.length} items`);
      } else {
        logger.info('Food text analysis parsing failed, attempting repair', { raw: rawResponse });

        // Attempt a repair pass if JSON is malformed
        const repaired = await this.repairFoodAnalysisFromText(description, rawResponse);
        if (repaired.success) {
          logger.info('Food text analysis repaired successfully');
          result = repaired;
        } else {
          logger.warn('Food text analysis repair failed', { raw: rawResponse });
        }
      }

      return result;
    } catch (error) {
      logger.error('Food text analysis error:', error);
      return {
        success: false,
        error: 'Gagal menganalisis deskripsi makanan',
        raw: error.message,
      };
    }
  }

  /**
   * Format analysis result for WhatsApp
   * @param {Object} result - Analysis result
   * @returns {string} Formatted message
   */
  formatForWhatsApp(result) {
    return formatFoodAnalysis(result);
  }

  /**
   * Repair malformed JSON from text analysis
   * @param {string} description - Original food description
   * @param {string} rawResponse - Raw model response
   * @returns {Promise<Object>} Repaired analysis result
   */
  async repairFoodAnalysisFromText(description, rawResponse) {
    try {
      const repairPrompt = `Perbaiki output JSON berikut agar valid dan lengkap sesuai skema.

KONTEKS MAKANAN:
"${description}"

SKEMA WAJIB (JSON):
{
  "foods": [
    {
      "name": "nama makanan",
      "portion": "porsi",
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number
    }
  ],
  "total": {
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number
  },
  "healthScore": number,
  "notes": "catatan singkat",
  "suggestions": "saran opsional atau null"
}

DATA YANG RUSAK:
${rawResponse}

Aturan:
- Jawab HANYA dengan JSON valid.
- Jangan gunakan markdown atau \`\`\`.
- Jika ada bagian hilang, isi dengan estimasi wajar.`;

      const repairedRaw = await geminiService.generateText(repairPrompt);
      return parseFoodAnalysis(repairedRaw);
    } catch (error) {
      logger.error('Food text repair error:', error);
      return { success: false, error: 'Gagal memperbaiki output AI', raw: rawResponse };
    }
  }

  /**
   * Repair malformed JSON from photo analysis
   * @param {string} rawResponse - Raw model response
   * @returns {Promise<Object>} Repaired analysis result
   */
  async repairFoodAnalysisFromPhoto(rawResponse) {
    try {
      const repairPrompt = `Perbaiki output JSON berikut agar valid dan lengkap sesuai skema.

SKEMA WAJIB (JSON):
{
  "foods": [
    {
      "name": "nama makanan",
      "portion": "porsi",
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number
    }
  ],
  "total": {
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number
  },
  "healthScore": number,
  "notes": "catatan singkat",
  "suggestions": "saran opsional atau null"
}

DATA YANG RUSAK:
${rawResponse}

Aturan:
- Jawab HANYA dengan JSON valid.
- Jangan gunakan markdown atau \`\`\`.
- Jika ada bagian hilang, isi dengan estimasi wajar.`;

      const repairedRaw = await geminiService.generateText(repairPrompt);
      return parseFoodAnalysis(repairedRaw);
    } catch (error) {
      logger.error('Food photo repair error:', error);
      return { success: false, error: 'Gagal memperbaiki output AI', raw: rawResponse };
    }
  }

  /**
   * Calculate nutrition totals from foods array
   * @param {Array} foods - Array of food items
   * @returns {Object} Total nutrients
   */
  calculateTotals(foods) {
    return foods.reduce(
      (acc, food) => ({
        calories: acc.calories + (food.calories || 0),
        protein: acc.protein + (food.protein || 0),
        carbs: acc.carbs + (food.carbs || 0),
        fat: acc.fat + (food.fat || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }

  /**
   * Calculate health score based on nutrition
   * @param {Object} nutrition - Nutrition data
   * @returns {number} Health score (1-10)
   */
  calculateHealthScore(nutrition) {
    let score = 5; // Base score

    // Protein bonus
    if (nutrition.protein >= 15) score += 1;
    if (nutrition.protein >= 25) score += 1;

    // Fiber bonus (if available)
    if (nutrition.fiber && nutrition.fiber >= 5) score += 1;

    // High fat penalty
    if (nutrition.fat > 30) score -= 1;
    if (nutrition.fat > 50) score -= 1;

    // High sugar penalty (if available)
    if (nutrition.sugar && nutrition.sugar > 20) score -= 1;

    // Balanced meal bonus
    const ratio = nutrition.protein / (nutrition.carbs || 1);
    if (ratio >= 0.2 && ratio <= 0.5) score += 1;

    return Math.max(1, Math.min(10, score));
  }
}

// Export singleton instance
module.exports = new FoodAnalysisAgent();

/**
 * Sadar Body - Fridge Agent
 * Analyzes fridge contents and suggests recipes
 */

const geminiService = require('../services/geminiService');
const imageService = require('../services/imageService');
const prompts = require('../prompts/templates');
const { parseFridgeContents } = require('../utils/parser');
const logger = require('../utils/logger');

class FridgeAgent {
  constructor() {
    this.name = 'FridgeAgent';
  }

  /**
   * Analyze fridge contents and suggest recipes
   * @param {Buffer} imageBuffer - Image data
   * @returns {Promise<Object>} Analysis result with recipes
   */
  async analyzeAndSuggest(imageBuffer) {
    try {
      logger.info('Analyzing fridge contents...');

      // Step 1: Detect ingredients
      const ingredients = await this.detectIngredients(imageBuffer);

      if (!ingredients.success || ingredients.data.ingredients.length === 0) {
        return {
          success: false,
          message: this.getNoIngredientsMessage(),
        };
      }

      // Step 2: Generate recipe suggestions
      const recipes = await this.generateRecipes(ingredients.data);

      logger.info(`Fridge analysis complete: ${ingredients.data.ingredients.length} ingredients found`);

      return {
        success: true,
        ingredients: ingredients.data,
        recipes,
        message: this.formatResponse(ingredients.data, recipes),
      };
    } catch (error) {
      logger.error('Fridge analysis error:', error);
      return {
        success: false,
        error: 'Gagal menganalisis isi kulkas',
        message: '❌ Maaf, gagal menganalisis foto kulkas. Pastikan foto jelas dan coba lagi ya!',
      };
    }
  }

  /**
   * Detect ingredients from fridge photo
   * @param {Buffer} imageBuffer - Image data
   * @returns {Promise<Object>} Detected ingredients
   */
  async detectIngredients(imageBuffer) {
    try {
      // Optimize image
      const optimizedImage = await imageService.optimizeForAnalysis(imageBuffer);

      // Detect ingredients using AI
      const rawResponse = await geminiService.analyzeImage(
        optimizedImage,
        prompts.fridgeDetection
      );

      // Parse response
      const parsed = parseFridgeContents(rawResponse);

      return parsed;
    } catch (error) {
      logger.error('Ingredient detection error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Generate recipe suggestions based on ingredients
   * @param {Object} ingredientData - Detected ingredients
   * @returns {Promise<string>} Recipe suggestions
   */
  async generateRecipes(ingredientData) {
    try {
      const ingredientNames = ingredientData.ingredients.map((i) => i.name);

      // Check for items that need to be used soon
      const urgentItems = ingredientData.ingredients
        .filter((i) => i.condition === 'hampir_busuk')
        .map((i) => i.name);

      const prompt = prompts.recipeGeneration(ingredientNames, urgentItems);
      const recipes = await geminiService.generateText(prompt);

      return recipes;
    } catch (error) {
      logger.error('Recipe generation error:', error);
      return 'Tidak bisa generate resep saat ini.';
    }
  }

  /**
   * Get cooking tips based on available ingredients
   * @param {Array} ingredients - List of ingredients
   * @returns {Promise<string>} Cooking tips
   */
  async getCookingTips(ingredients) {
    try {
      const prompt = `Berdasarkan bahan: ${ingredients.join(', ')}

Berikan 3 tips memasak praktis:
1. Tips penyimpanan agar awet
2. Kombinasi rasa yang cocok
3. Cara masak tercepat

Format singkat dengan emoji.`;

      return await geminiService.generateText(prompt);
    } catch (error) {
      logger.error('Cooking tips error:', error);
      return '';
    }
  }

  /**
   * Format response for WhatsApp
   * @param {Object} ingredients - Ingredient data
   * @param {string} recipes - Recipe suggestions
   * @returns {string} Formatted message
   */
  formatResponse(ingredients, recipes) {
    let message = `🧊 *VIRTUAL FRIDGE*\n\n`;

    // Ingredients section
    message += `📦 *Bahan Terdeteksi:*\n`;

    // Group by category
    const grouped = this.groupByCategory(ingredients.ingredients);

    for (const [category, items] of Object.entries(grouped)) {
      const emoji = this.getCategoryEmoji(category);
      message += `\n${emoji} *${this.formatCategory(category)}:*\n`;

      items.forEach((item) => {
        const conditionWarning = item.condition === 'hampir_busuk' ? ' ⚠️' : '';
        message += `  • ${item.name}${conditionWarning}\n`;
      });
    }

    // Notes
    if (ingredients.notes) {
      message += `\n📝 ${ingredients.notes}\n`;
    }

    // Recipe suggestions
    message += `\n━━━━━━━━━━━━━━━━━\n`;
    message += `👨‍🍳 *REKOMENDASI RESEP:*\n\n`;
    message += recipes;

    message += `\n\n_Kirim foto kulkas lagi untuk update! 📸_`;

    return message;
  }

  /**
   * Group ingredients by category
   * @param {Array} ingredients - Ingredients list
   * @returns {Object} Grouped ingredients
   */
  groupByCategory(ingredients) {
    return ingredients.reduce((acc, item) => {
      const category = item.category || 'other';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(item);
      return acc;
    }, {});
  }

  /**
   * Get emoji for category
   * @param {string} category - Category name
   * @returns {string} Emoji
   */
  getCategoryEmoji(category) {
    const emojis = {
      protein: '🥩',
      sayur: '🥬',
      buah: '🍎',
      dairy: '🥛',
      bumbu: '🧄',
      minuman: '🥤',
      frozen: '🧊',
      other: '📦',
    };
    return emojis[category] || '📦';
  }

  /**
   * Format category name for display
   * @param {string} category - Category key
   * @returns {string} Formatted name
   */
  formatCategory(category) {
    const names = {
      protein: 'Protein',
      sayur: 'Sayuran',
      buah: 'Buah-buahan',
      dairy: 'Susu & Olahan',
      bumbu: 'Bumbu',
      minuman: 'Minuman',
      frozen: 'Frozen Food',
      other: 'Lainnya',
    };
    return names[category] || 'Lainnya';
  }

  /**
   * Get message when no ingredients detected
   * @returns {string} Message
   */
  getNoIngredientsMessage() {
    return `🧊 *VIRTUAL FRIDGE*

😅 Hmm, sepertinya kulkasnya kosong atau foto kurang jelas.

*Tips foto kulkas:*
1. 📸 Buka pintu kulkas lebar-lebar
2. 💡 Pastikan pencahayaan cukup
3. 🎯 Foto dari depan, semua rak terlihat

_Coba foto ulang ya!_`;
  }
}

// Export singleton instance
module.exports = new FridgeAgent();

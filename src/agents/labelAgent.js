/**
 * Sadar Body - Label Agent
 * Analyzes nutrition labels from packaged foods
 */

const geminiService = require('../services/geminiService');
const imageService = require('../services/imageService');
const prompts = require('../prompts/templates');
const { parseLabelAnalysis } = require('../utils/parser');
const logger = require('../utils/logger');

class LabelAgent {
  constructor() {
    this.name = 'LabelAgent';
  }

  /**
   * Analyze nutrition label from photo
   * @param {Buffer} imageBuffer - Image data
   * @returns {Promise<Object>} Analysis result
   */
  async analyzeLabel(imageBuffer) {
    try {
      logger.info('Analyzing nutrition label...');

      // Optimize image for better OCR
      const optimizedImage = await imageService.optimizeForAnalysis(imageBuffer, {
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 90, // Higher quality for text
      });

      // Analyze using AI
      const rawResponse = await geminiService.analyzeImage(
        optimizedImage,
        prompts.labelAnalysis
      );

      // Parse the response
      const parsed = parseLabelAnalysis(rawResponse);

      if (parsed.success) {
        logger.info(`Label analysis complete: ${parsed.data.productName || 'Unknown product'}`);
      } else {
        logger.warn('Label analysis parsing failed');
      }

      return {
        ...parsed,
        message: this.formatForWhatsApp(parsed),
      };
    } catch (error) {
      logger.error('Label analysis error:', error);
      return {
        success: false,
        error: 'Gagal menganalisis label',
        message: '❌ Maaf, tidak bisa membaca label. Pastikan foto jelas dan fokus pada tabel nutrisi.',
      };
    }
  }

  /**
   * Format analysis result for WhatsApp
   * @param {Object} result - Analysis result
   * @returns {string} Formatted message
   */
  formatForWhatsApp(result) {
    if (!result.success) {
      return '❌ Maaf, tidak bisa membaca label. Pastikan foto jelas dan fokus pada tabel nutrisi.';
    }

    const { data } = result;
    let message = `🏷️ *LABEL DETEKTIF*\n\n`;

    // Product name
    if (data.productName) {
      message += `📦 *${data.productName}*\n`;
    }

    // Serving size
    if (data.servingSize) {
      message += `📏 Takaran saji: ${data.servingSize}\n`;
    }
    message += `\n`;

    // Nutrition info
    message += `📊 *Nilai Gizi per Sajian:*\n`;
    const n = data.nutritionPerServing || data.nutritionPer100g || {};
    
    if (n.calories) message += `🔥 Kalori: ${n.calories} kkal\n`;
    if (n.protein) message += `💪 Protein: ${n.protein}g\n`;
    if (n.carbs) message += `🍚 Karbohidrat: ${n.carbs}g\n`;
    if (n.sugar !== undefined) message += `🍬 Gula: ${n.sugar}g\n`;
    if (n.fat) message += `🧈 Lemak total: ${n.fat}g\n`;
    if (n.saturatedFat !== undefined) message += `   • Lemak jenuh: ${n.saturatedFat}g\n`;
    if (n.sodium) message += `🧂 Sodium: ${n.sodium}mg\n`;
    if (n.fiber !== undefined) message += `🌾 Serat: ${n.fiber}g\n`;
    message += `\n`;

    // Warnings
    if (data.warnings && data.warnings.length > 0) {
      message += `⚠️ *PERINGATAN:*\n`;
      data.warnings.forEach((w) => {
        const emoji = this.getWarningEmoji(w.type);
        message += `${emoji} ${w.message}\n`;
      });
      message += `\n`;
    }

    // Health Score
    if (data.healthScore) {
      const scoreEmoji = data.healthScore >= 7 ? '🟢' : data.healthScore >= 4 ? '🟡' : '🔴';
      message += `${scoreEmoji} *Health Score:* ${data.healthScore}/10\n\n`;
    }

    // Verdict
    if (data.verdict) {
      message += `📝 *Kesimpulan:*\n${data.verdict}\n`;
    }

    // Alternative suggestions
    if (data.alternatives) {
      message += `\n💡 *Alternatif lebih sehat:*\n${data.alternatives}\n`;
    }

    message += `\n_Kirim foto label lain untuk cek! 📸_`;

    return message;
  }

  /**
   * Get warning emoji by type
   * @param {string} type - Warning type
   * @returns {string} Emoji
   */
  getWarningEmoji(type) {
    const emojis = {
      high_sugar: '🍬',
      high_sodium: '🧂',
      high_fat: '🧈',
      high_saturated_fat: '⚠️',
      additive: '🧪',
      allergen: '🚨',
      artificial: '🔬',
      preservative: '⚗️',
    };
    return emojis[type] || '⚠️';
  }

  /**
   * Compare two product labels
   * @param {Object} label1 - First label data
   * @param {Object} label2 - Second label data
   * @returns {string} Comparison result
   */
  compareLabels(label1, label2) {
    let message = `🏷️ *PERBANDINGAN PRODUK*\n\n`;

    // Product 1
    message += `*${label1.productName || 'Produk 1'}*\n`;
    message += this.formatNutritionBrief(label1);
    message += `\n`;

    // Product 2
    message += `*${label2.productName || 'Produk 2'}*\n`;
    message += this.formatNutritionBrief(label2);
    message += `\n`;

    // Winner
    const score1 = label1.healthScore || 5;
    const score2 = label2.healthScore || 5;

    message += `━━━━━━━━━━━━━━━━━\n`;
    if (score1 > score2) {
      message += `🏆 *${label1.productName || 'Produk 1'}* lebih sehat!`;
    } else if (score2 > score1) {
      message += `🏆 *${label2.productName || 'Produk 2'}* lebih sehat!`;
    } else {
      message += `🤝 Keduanya setara dari segi nutrisi.`;
    }

    return message;
  }

  /**
   * Format brief nutrition info
   * @param {Object} data - Label data
   * @returns {string} Brief format
   */
  formatNutritionBrief(data) {
    const n = data.nutritionPerServing || data.nutritionPer100g || {};
    let brief = '';

    brief += `🔥 ${n.calories || '?'} kkal | `;
    brief += `💪 ${n.protein || '?'}g protein | `;
    brief += `🍬 ${n.sugar || '?'}g gula\n`;
    brief += `Health Score: ${data.healthScore || '?'}/10\n`;

    return brief;
  }

  /**
   * Analyze if product is suitable for specific diet
   * @param {Object} labelData - Label analysis data
   * @param {string} diet - Diet type (keto/lowcarb/diabetes/etc)
   * @returns {Object} Suitability analysis
   */
  analyzeDietSuitability(labelData, diet) {
    const n = labelData.nutritionPerServing || labelData.nutritionPer100g || {};
    const result = {
      suitable: false,
      reasons: [],
      score: 0,
    };

    switch (diet.toLowerCase()) {
      case 'keto':
      case 'lowcarb':
        if (n.carbs <= 5) {
          result.suitable = true;
          result.score = 10;
          result.reasons.push('✅ Karbo sangat rendah, cocok untuk keto');
        } else if (n.carbs <= 10) {
          result.suitable = true;
          result.score = 7;
          result.reasons.push('✅ Karbo cukup rendah');
        } else {
          result.suitable = false;
          result.score = 3;
          result.reasons.push(`❌ Karbo terlalu tinggi (${n.carbs}g)`);
        }
        break;

      case 'diabetes':
        if (n.sugar <= 3) {
          result.suitable = true;
          result.score = 9;
          result.reasons.push('✅ Gula sangat rendah');
        } else if (n.sugar <= 8) {
          result.suitable = true;
          result.score = 6;
          result.reasons.push('⚠️ Gula sedang, konsumsi terbatas');
        } else {
          result.suitable = false;
          result.score = 2;
          result.reasons.push(`❌ Gula terlalu tinggi (${n.sugar}g)`);
        }
        break;

      case 'hipertensi':
      case 'lowsodium':
        if (n.sodium <= 200) {
          result.suitable = true;
          result.score = 9;
          result.reasons.push('✅ Sodium rendah');
        } else if (n.sodium <= 500) {
          result.suitable = true;
          result.score = 6;
          result.reasons.push('⚠️ Sodium sedang');
        } else {
          result.suitable = false;
          result.score = 2;
          result.reasons.push(`❌ Sodium terlalu tinggi (${n.sodium}mg)`);
        }
        break;

      default:
        result.suitable = true;
        result.score = labelData.healthScore || 5;
        result.reasons.push('ℹ️ Tidak ada pembatasan khusus');
    }

    return result;
  }
}

// Export singleton instance
module.exports = new LabelAgent();

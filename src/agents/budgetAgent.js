/**
 * Sadar Body - Budget Agent
 * Recommends budget-friendly nutritious meals
 */

const geminiService = require('../services/geminiService');
const prompts = require('../prompts/templates');
const { PRICE_REFERENCE } = require('../config/constants');
const logger = require('../utils/logger');

class BudgetAgent {
  constructor() {
    this.name = 'BudgetAgent';
  }

  /**
   * Get meal recommendation based on budget
   * @param {number} budget - Budget in IDR
   * @param {Object} preferences - User preferences
   * @returns {Promise<string>} Recommendation
   */
  async getRecommendation(budget, preferences = {}) {
    try {
      logger.info(`Getting budget meal recommendation for Rp${budget}`);

      // Validate budget
      if (budget < 5000) {
        return this.getLowBudgetResponse(budget);
      }

      if (budget > 100000) {
        return this.getHighBudgetResponse(budget);
      }

      // Generate recommendation using AI
      const prompt = prompts.budgetMeal(budget, preferences);
      const response = await geminiService.generateText(prompt);

      // Format and return
      return this.formatResponse(response, budget);
    } catch (error) {
      logger.error('Budget recommendation error:', error);
      return '❌ Maaf, gagal membuat rekomendasi. Coba lagi ya!';
    }
  }

  /**
   * Get recommendation with specific goal
   * @param {number} budget - Budget in IDR
   * @param {string} goal - Goal (protein/energy/balanced)
   * @returns {Promise<string>} Recommendation
   */
  async getGoalBasedRecommendation(budget, goal) {
    const preferences = { goal };
    return this.getRecommendation(budget, preferences);
  }

  /**
   * Get quick meal ideas under a certain budget
   * @param {number} maxBudget - Maximum budget
   * @returns {Promise<string>} Quick meal ideas
   */
  async getQuickMeals(maxBudget = 15000) {
    try {
      const prompt = `Berikan 5 ide makan cepat dan bergizi dengan budget maksimal Rp${maxBudget.toLocaleString('id-ID')}.

Format:
🍽️ *IDE MAKAN CEPAT (≤ Rp${maxBudget.toLocaleString('id-ID')})*

1. [Nama] - Rp[harga]
   🔥 [kalori] kkal | 💪 [protein]g
   📍 [dimana beli]

2. ...

Fokus pada:
- Makanan yang gampang didapat (warteg, Indomaret, warung)
- Praktis untuk anak kos
- Bergizi seimbang`;

      const response = await geminiService.generateText(prompt);
      return response;
    } catch (error) {
      logger.error('Quick meals error:', error);
      return '❌ Maaf, gagal membuat daftar. Coba lagi ya!';
    }
  }

  /**
   * Calculate meal combinations within budget
   * @param {number} budget - Budget in IDR
   * @returns {Array} Possible meal combinations
   */
  calculateCombinations(budget) {
    const combinations = [];
    const items = Object.entries(PRICE_REFERENCE);

    // Simple combination finder
    // Nasi + Lauk + Sayur pattern
    const nasi = items.find(([name]) => name === 'nasi_putih');
    const lauks = items.filter(([name]) =>
      ['ayam_goreng', 'telur_dadar', 'tempe_goreng', 'tahu_goreng', 'ikan_goreng'].includes(name)
    );
    const sayurs = items.filter(([name]) =>
      ['sayur_bayam', 'sayur_kangkung', 'sayur_sop'].includes(name)
    );

    if (!nasi) return combinations;

    for (const lauk of lauks) {
      for (const sayur of sayurs) {
        const total = nasi[1].price + lauk[1].price + sayur[1].price;
        if (total <= budget) {
          combinations.push({
            items: [nasi, lauk, sayur],
            total,
            calories: nasi[1].calories + lauk[1].calories + sayur[1].calories,
          });
        }
      }
    }

    // Sort by nutrition value (calories per rupiah)
    combinations.sort((a, b) => b.calories / b.total - a.calories / a.total);

    return combinations.slice(0, 5);
  }

  /**
   * Get response for very low budget
   * @param {number} budget - Budget
   * @returns {string} Response
   */
  getLowBudgetResponse(budget) {
    return `😅 Budget Rp${budget.toLocaleString('id-ID')} memang challenging, tapi tetap bisa kok!

🍽️ *OPSI SUPER HEMAT:*

1. *Nasi + Telur Dadar* - ~Rp5.000
   🔥 280 kkal | 💪 12g protein

2. *Nasi + Tempe 2 potong* - ~Rp5.000
   🔥 250 kkal | 💪 10g protein

3. *Bubur Ayam Gerobak* - ~Rp5.000-7.000
   🔥 300 kkal | 💪 10g protein

💡 *Tips:*
- Cari warteg yang bisa setengah porsi
- Telur rebus Indomaret Rp3.000 bisa jadi snack protein
- Air putih gratis lebih sehat dari minuman manis!

_Budget lebih tinggi? Ketik "budget [nominal]"_`;
  }

  /**
   * Get response for high budget
   * @param {number} budget - Budget
   * @returns {string} Response
   */
  getHighBudgetResponse(budget) {
    return `💰 Wah, budget Rp${budget.toLocaleString('id-ID')} cukup leluasa nih!

Dengan budget ini, kamu bisa:

🍽️ *OPSI PREMIUM:*

1. *Nasi + Ayam + Sayur + Buah + Susu*
   Budget: ~Rp30.000-40.000
   🔥 800 kkal | 💪 35g protein

2. *Meal di Restoran Sehat*
   Budget: ~Rp40.000-60.000
   (Salad bar, poke bowl, dll)

3. *Grocery untuk 2-3x Makan*
   Budget: Rp100.000
   🛒 Telur 1 rak, sayur, buah, protein

💡 *Saran:*
Dengan budget ini, lebih baik meal prep beberapa hari sekaligus. Lebih hemat dan bisa kontrol nutrisi!

_Mau rekomendasi spesifik? Sebutkan preferensimu!_`;
  }

  /**
   * Format response
   * @param {string} response - Raw response
   * @param {number} budget - Budget
   * @returns {string} Formatted response
   */
  formatResponse(response, budget) {
    return `${response}

_Budget lain? Ketik: "budget [nominal]"_
_Contoh: budget 15000_`;
  }

  /**
   * Parse budget from text
   * @param {string} text - Text containing budget
   * @returns {number|null} Parsed budget
   */
  static parseBudget(text) {
    // Handle various formats
    const patterns = [
      /budget\s*(\d+)/i,
      /rp\.?\s*(\d+)/i,
      /(\d+)\s*(ribu|rb|k)/i,
      /(\d{4,})/,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        let amount = parseInt(match[1]);

        // Handle "ribu" suffix
        if (match[2] && /ribu|rb|k/i.test(match[2])) {
          amount *= 1000;
        }

        // Handle if user typed without thousands (e.g., "15" meaning 15000)
        if (amount < 1000 && amount > 0) {
          amount *= 1000;
        }

        return amount;
      }
    }

    return null;
  }
}

// Export singleton instance
module.exports = new BudgetAgent();

/**
 * Sadar Body - Consultation Agent
 * Handles nutrition Q&A and provides dietary advice
 */

const geminiService = require('../services/geminiService');
const prompts = require('../prompts/templates');
const logger = require('../utils/logger');

class ConsultationAgent {
  constructor() {
    this.name = 'ConsultationAgent';
    this.conversationHistory = new Map();
  }

  /**
   * Answer a nutrition question
   * @param {string} question - User's question
   * @param {Object} userContext - User context
   * @returns {Promise<string>} Answer
   */
  async answer(question, userContext = {}) {
    try {
      logger.info(`Processing consultation: "${question.substring(0, 50)}..."`);

      // Build context-aware prompt
      const contextPrompt = this.buildContextPrompt(question, userContext);

      // Get AI response
      const response = await geminiService.generateText(contextPrompt);

      // Format and return
      const formattedResponse = this.formatResponse(response);

      logger.info('Consultation response generated successfully');

      return formattedResponse;
    } catch (error) {
      logger.error('Consultation error:', error);
      return '❌ Maaf, ada masalah saat memproses pertanyaanmu. Coba tanya lagi ya!';
    }
  }

  /**
   * Build context-aware prompt
   * @param {string} question - User's question
   * @param {Object} userContext - User context
   * @returns {string} Full prompt
   */
  buildContextPrompt(question, userContext = {}) {
    let contextSection = '';

    if (userContext.history) {
      contextSection += `- Riwayat makan terakhir: ${userContext.history}\n`;
    }
    if (userContext.goal) {
      contextSection += `- Tujuan: ${userContext.goal}\n`;
    }
    if (userContext.restrictions) {
      contextSection += `- Pembatasan: ${userContext.restrictions}\n`;
    }
    if (userContext.todayCalories) {
      contextSection += `- Kalori hari ini: ${userContext.todayCalories} kkal\n`;
    }

    return `${prompts.consultationSystem}

${contextSection ? `KONTEKS USER:\n${contextSection}\n` : ''}
PERTANYAAN USER:
"${question}"

Jawab dengan gaya Sadar Body:`;
  }

  /**
   * Compare two foods
   * @param {string} food1 - First food
   * @param {string} food2 - Second food
   * @returns {Promise<string>} Comparison result
   */
  async compareFoods(food1, food2) {
    try {
      logger.info(`Comparing foods: "${food1}" vs "${food2}"`);

      const prompt = prompts.foodComparison(food1, food2);
      const response = await geminiService.generateText(prompt);

      return response;
    } catch (error) {
      logger.error('Food comparison error:', error);
      return '❌ Maaf, gagal membandingkan makanan. Coba lagi ya!';
    }
  }

  /**
   * Get diet advice based on goal
   * @param {string} goal - User's goal (cutting/bulking/maintenance)
   * @param {Object} currentStats - Current nutrition stats
   * @returns {Promise<string>} Diet advice
   */
  async getDietAdvice(goal, currentStats = {}) {
    try {
      const prompt = `${prompts.consultationSystem}

USER memiliki tujuan: ${goal}
${currentStats.averageCalories ? `Rata-rata kalori harian: ${currentStats.averageCalories} kkal` : ''}
${currentStats.averageProtein ? `Rata-rata protein harian: ${currentStats.averageProtein}g` : ''}

Berikan saran diet yang:
1. Spesifik untuk tujuan ${goal}
2. Realistis untuk budget mahasiswa Indonesia
3. Mudah diikuti

Format dengan emoji dan poin-poin yang jelas.`;

      const response = await geminiService.generateText(prompt);
      return response;
    } catch (error) {
      logger.error('Diet advice error:', error);
      return '❌ Maaf, gagal memberikan saran diet. Coba lagi ya!';
    }
  }

  /**
   * Answer food myth or fact
   * @param {string} claim - The claim to verify
   * @returns {Promise<string>} Myth busting result
   */
  async mythOrFact(claim) {
    try {
      const prompt = `${prompts.consultationSystem}

USER bertanya tentang klaim berikut:
"${claim}"

Jawab dengan format:
✅ FAKTA atau ❌ MITOS

Lalu jelaskan:
1. Kenapa fakta/mitos
2. Bukti ilmiahnya (sederhana)
3. Rekomendasi praktis

Gunakan bahasa santai dan mudah dipahami.`;

      const response = await geminiService.generateText(prompt);
      return response;
    } catch (error) {
      logger.error('Myth/fact error:', error);
      return '❌ Maaf, gagal memverifikasi klaim. Coba lagi ya!';
    }
  }

  /**
   * Format response for WhatsApp
   * @param {string} response - Raw response
   * @returns {string} Formatted response
   */
  formatResponse(response) {
    // Clean up response
    let formatted = response.trim();

    // Add follow-up prompt
    formatted += '\n\n_Ada pertanyaan lain? Kirim aja! 💬_';

    return formatted;
  }

  /**
   * Store conversation context for multi-turn dialogue
   * @param {string} userId - User ID
   * @param {Object} context - Conversation context
   */
  setConversationContext(userId, context) {
    this.conversationHistory.set(userId, {
      ...context,
      timestamp: Date.now(),
    });
  }

  /**
   * Get conversation context
   * @param {string} userId - User ID
   * @returns {Object|null} Conversation context
   */
  getConversationContext(userId) {
    const context = this.conversationHistory.get(userId);

    // Check if context is still valid (5 minute timeout)
    if (context && Date.now() - context.timestamp < 5 * 60 * 1000) {
      return context;
    }

    // Clear stale context
    this.conversationHistory.delete(userId);
    return null;
  }
}

// Export singleton instance
module.exports = new ConsultationAgent();

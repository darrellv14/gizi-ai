/**
 * Sadar Body - Main Entry Point
 * WhatsApp Calorie Tracking Chatbot
 */

require('dotenv').config();

const { env, validateEnv } = require('./config/env');
const { INTENTS, USER_STATES } = require('./config/constants');
const whatsappService = require('./services/whatsappService');
const sheetsService = require('./services/sheetsService');
const stateManager = require('./services/stateManager');
const cronScheduler = require('./scheduler/cronJobs');
const logger = require('./utils/logger');

// Import all agents
const routerAgent = require('./agents/routerAgent');
const foodAnalysisAgent = require('./agents/foodAnalysisAgent');
const trackingAgent = require('./agents/trackingAgent');
const consultationAgent = require('./agents/consultationAgent');
const budgetAgent = require('./agents/budgetAgent');
const fridgeAgent = require('./agents/fridgeAgent');
const labelAgent = require('./agents/labelAgent');
const reportAgent = require('./agents/reportAgent');

/**
 * Main message handler
 */
class MessageHandler {
  /**
   * Process incoming message
   * @param {Object} messageData - Message data from WhatsApp
   * @returns {Promise<string>} Response message
   */
  async process(messageData) {
    const { userId, content, hasMedia, type, mediaBuffer } = messageData;

    try {
      logger.info(`Processing message from ${userId}: type=${type}, hasMedia=${hasMedia}`);

      // 1. Get or create user
      await sheetsService.getOrCreateUser(userId);

      // 2. Check for pending state (awaiting confirmation, etc.)
      const userState = stateManager.getState(userId);
      if (userState.state !== USER_STATES.IDLE) {
        return await this.handleStatefulMessage(userId, content, userState, messageData);
      }

      // 3. Route to appropriate agent
      const classification = await routerAgent.classify({
        type,
        content: content || '',
        hasMedia,
        mediaBuffer,
      });

      logger.info(`Intent classified: ${classification.intent} (confidence: ${classification.confidence})`);

      // 4. Execute agent based on intent
      return await this.executeIntent(userId, classification, messageData);
    } catch (error) {
      logger.error('Error processing message:', error);
      return '❌ Maaf, terjadi error. Coba lagi ya!';
    }
  }

  /**
   * Handle message when user is in a specific state
   * @param {string} userId - User ID
   * @param {string} content - Message content
   * @param {Object} userState - Current user state
   * @param {Object} messageData - Full message data
   * @returns {Promise<string>} Response
   */
  async handleStatefulMessage(userId, content, userState, messageData) {
    const { state, context } = userState;

    logger.info(`Handling stateful message: state=${state}`);

    switch (state) {
      case USER_STATES.AWAITING_CONFIRMATION: {
        // User is confirming food log
        if (routerAgent.isConfirmation(content)) {
          const pendingData = stateManager.getPendingData(userId);

          if (pendingData) {
            const result = await trackingAgent.logMeal(userId, pendingData);
            stateManager.clearState(userId);
            return result.message;
          }

          stateManager.clearState(userId);
          return '❓ Tidak ada data untuk dicatat. Kirim foto atau tulis makanan dulu ya!';
        }

        if (routerAgent.isRejection(content)) {
          stateManager.clearState(userId);
          return '👍 Oke, tidak jadi dicatat. Kirim makanan lain kalau mau!';
        }

        // If neither, treat as new input
        stateManager.clearState(userId);
        return await this.process(messageData);
      }

      case USER_STATES.AWAITING_MEAL_TYPE: {
        // User is selecting meal type
        const mealTypes = ['sarapan', 'makan siang', 'snack', 'makan malam'];
        const lowerContent = content.toLowerCase();
        const matchedType = mealTypes.find((type) => lowerContent.includes(type));

        if (matchedType) {
          const pendingData = stateManager.getPendingData(userId);

          if (pendingData) {
            const result = await trackingAgent.logMeal(userId, pendingData, matchedType);
            stateManager.clearState(userId);
            return result.message;
          }
        }

        stateManager.clearState(userId);
        return '❓ Tidak mengenali jenis makanan. Coba lagi ya!';
      }

      case USER_STATES.AWAITING_BUDGET: {
        // User is providing budget amount
        const budget = budgetAgent.constructor.parseBudget(content);

        if (budget) {
          stateManager.clearState(userId);
          return await budgetAgent.getRecommendation(budget, context.preferences || {});
        }

        return '❓ Masukkan nominal budget (contoh: 15000 atau 15rb)';
      }

      default:
        stateManager.clearState(userId);
        return await this.process(messageData);
    }
  }

  /**
   * Execute agent based on classified intent
   * @param {string} userId - User ID
   * @param {Object} classification - Intent classification
   * @param {Object} messageData - Message data
   * @returns {Promise<string>} Response
   */
  async executeIntent(userId, classification, messageData) {
    const { content, mediaBuffer } = messageData;

    switch (classification.intent) {
      case INTENTS.FOOD_PHOTO: {
        const result = await foodAnalysisAgent.analyzePhoto(mediaBuffer, {});

        if (result.success) {
          stateManager.setPendingData(userId, result.data);
          stateManager.setState(userId, USER_STATES.AWAITING_CONFIRMATION, {});
        }

        return foodAnalysisAgent.formatForWhatsApp(result);
      }

      case INTENTS.FOOD_TEXT: {
        const result = await foodAnalysisAgent.analyzeText(content, {});

        if (result.success) {
          stateManager.setPendingData(userId, result.data);
          stateManager.setState(userId, USER_STATES.AWAITING_CONFIRMATION, {});
        }

        return foodAnalysisAgent.formatForWhatsApp(result);
      }

      case INTENTS.TRACK_MEAL: {
        const pendingData = stateManager.getPendingData(userId);

        if (pendingData) {
          const result = await trackingAgent.logMeal(userId, pendingData);
          stateManager.clearState(userId);
          return result.message;
        }

        return '❓ Tidak ada makanan untuk dicatat. Kirim foto atau tulis makanan dulu ya!';
      }

      case INTENTS.VIEW_TODAY: {
        const result = await trackingAgent.getTodaySummary(userId);
        return result.message;
      }

      case INTENTS.VIEW_WEEKLY: {
        const result = await reportAgent.generateWeeklyReport(userId);
        return result.message;
      }

      case INTENTS.CONSULTATION: {
        return await consultationAgent.answer(content, {});
      }

      case INTENTS.BUDGET_MEAL: {
        const budget = budgetAgent.constructor.parseBudget(content);

        if (budget) {
          return await budgetAgent.getRecommendation(budget);
        }

        // Ask for budget
        stateManager.setState(userId, USER_STATES.AWAITING_BUDGET, {});
        return '💰 Berapa budget makan kamu?\n\n_Contoh: 15000 atau 15rb_';
      }

      case INTENTS.FRIDGE_SCAN: {
        if (mediaBuffer) {
          const result = await fridgeAgent.analyzeAndSuggest(mediaBuffer);
          return result.message;
        }

        return '📸 Kirim foto isi kulkasmu untuk mendapat rekomendasi resep!';
      }

      case INTENTS.LABEL_SCAN: {
        if (mediaBuffer) {
          const result = await labelAgent.analyzeLabel(mediaBuffer);
          return result.message;
        }

        return '📸 Kirim foto label nutrisi (Nutrition Facts) untuk analisis!';
      }

      case INTENTS.SET_TARGET: {
        return this.handleSetTarget(userId, content);
      }

      case INTENTS.HELP: {
        return this.getHelpMessage();
      }

      case INTENTS.UNKNOWN:
      default: {
        return '🤔 Maaf, aku tidak mengerti. Coba kirim foto makanan atau ketik "help" untuk bantuan.';
      }
    }
  }

  /**
   * Handle set target intent
   * @param {string} userId - User ID
   * @param {string} content - Message content
   * @returns {Promise<string>} Response
   */
  async handleSetTarget(userId, content) {
    // Parse target from content
    const calorieMatch = content.match(/(\d+)\s*(kkal|kalori|cal)/i);

    if (calorieMatch) {
      const targetCalories = parseInt(calorieMatch[1]);

      await trackingAgent.updateUserTargets(userId, {
        calories: targetCalories,
        protein: Math.round(targetCalories * 0.025), // ~25g per 1000 kcal
        carbs: Math.round(targetCalories * 0.125), // ~125g per 1000 kcal
        fat: Math.round(targetCalories * 0.033), // ~33g per 1000 kcal
      });

      return `✅ Target kalori diset ke ${targetCalories} kkal/hari!\n\n_Target makro disesuaikan otomatis._`;
    }

    return `🎯 *Cara Set Target:*

Ketik: "target 2000 kkal"

Atau pilih preset:
• "target cutting" → 1500 kkal
• "target maintenance" → 2000 kkal  
• "target bulking" → 2500 kkal`;
  }

  /**
   * Get help message
   * @returns {string} Help message
   */
  getHelpMessage() {
    return `👋 *Halo! Aku Sadar Body*

Asisten gizi pribadimu via WhatsApp 🥗

*Apa yang bisa aku bantu:*

📸 *Kirim foto makanan*
→ Analisis kalori & nutrisi instan

✍️ *Ketik nama makanan*
→ Contoh: "nasi goreng + telur"

💰 *Cari menu hemat*
→ Contoh: "budget 15000"

📊 *Lihat progress*
→ Ketik: "hari ini" atau "minggu ini"

🧊 *Scan isi kulkas*
→ Kirim foto kulkasmu

🏷️ *Cek label kemasan*
→ Kirim foto nutrition facts

🎯 *Set target kalori*
→ Ketik: "target 2000 kkal"

💬 *Tanya seputar gizi*
→ Tanya apa aja!

━━━━━━━━━━━━━━━━━
_Mulai dengan kirim foto makananmu! 📸_`;
  }
}

// Initialize handler
const messageHandler = new MessageHandler();

/**
 * Application startup
 */
async function startApp() {
  logger.info('🥗 Starting Sadar Body...');

  // Validate environment
  if (!validateEnv()) {
    logger.error('Environment validation failed');
    process.exit(1);
  }

  try {
    // Initialize Google Sheets
    logger.info('Initializing Google Sheets...');
    await sheetsService.init();

    // Initialize WhatsApp with message handler
    logger.info('Initializing WhatsApp...');
    await whatsappService.init(async (messageData) => {
      return await messageHandler.process(messageData);
    });

    // Initialize cron scheduler
    logger.info('Initializing scheduler...');
    cronScheduler.init();

    logger.info('✅ Sadar Body is ready!');
  } catch (error) {
    logger.error('Failed to start application:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Shutting down...');
  cronScheduler.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Shutting down...');
  cronScheduler.stop();
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection at:', promise, 'reason:', reason);
});

// Export for testing
module.exports = {
  messageHandler,
  startApp,
};

// Start application
if (require.main === module) {
  startApp();
}

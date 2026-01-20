/**
 * Sadar Body - Router Agent
 * Classifies user intent and routes to appropriate agent
 */

const geminiService = require('../services/geminiService');
const { INTENTS, INTENT_KEYWORDS, FOOD_INDICATORS } = require('../config/constants');
const logger = require('../utils/logger');

class RouterAgent {
  constructor() {
    this.name = 'RouterAgent';
  }

  /**
   * Classify user message intent
   * @param {Object} message - Message object
   * @returns {Promise<Object>} Classification result
   */
  async classify(message) {
    const { type, content, hasMedia, mediaBuffer } = message;

    logger.debug(`Classifying message: type=${type}, hasMedia=${hasMedia}`);

    // 1. Handle media messages (photos)
    if (hasMedia && type === 'image') {
      return await this.classifyImage(mediaBuffer);
    }

    // 2. Handle text messages
    if (!content || content.trim() === '') {
      return { intent: INTENTS.UNKNOWN, confidence: 0.1 };
    }

    return this.classifyText(content);
  }

  /**
   * Classify text message
   * @param {string} content - Message content
   * @returns {Object} Classification result
   */
  classifyText(content) {
    const lowerContent = content.toLowerCase().trim();

    // Check each intent's keywords
    for (const [intentKey, keywords] of Object.entries(INTENT_KEYWORDS)) {
      for (const keyword of keywords) {
        if (lowerContent.includes(keyword)) {
          logger.debug(`Matched intent: ${intentKey} via keyword: ${keyword}`);
          return {
            intent: INTENTS[intentKey],
            confidence: 0.85,
            matchedKeyword: keyword,
          };
        }
      }
    }

    // Check if it looks like food description
    if (this.looksLikeFood(lowerContent)) {
      logger.debug('Classified as food text');
      return {
        intent: INTENTS.FOOD_TEXT,
        confidence: 0.75,
      };
    }

    // Check if it's a question (likely consultation)
    if (this.isQuestion(lowerContent)) {
      logger.debug('Classified as consultation (question)');
      return {
        intent: INTENTS.CONSULTATION,
        confidence: 0.7,
      };
    }

    // Default to consultation for unknown text
    logger.debug('Defaulting to consultation');
    return {
      intent: INTENTS.CONSULTATION,
      confidence: 0.5,
    };
  }

  /**
   * Classify image type using AI
   * @param {Buffer} imageBuffer - Image data
   * @returns {Promise<Object>} Classification result
   */
  async classifyImage(imageBuffer) {
    try {
      const classification = await geminiService.classifyImage(imageBuffer);

      const intentMap = {
        food: INTENTS.FOOD_PHOTO,
        fridge: INTENTS.FRIDGE_SCAN,
        label: INTENTS.LABEL_SCAN,
        unknown: INTENTS.UNKNOWN,
      };

      const intent = intentMap[classification] || INTENTS.UNKNOWN;
      
      logger.debug(`Image classified as: ${classification}`);
      
      return {
        intent,
        confidence: 0.9,
        imageType: classification,
      };
    } catch (error) {
      logger.error('Image classification failed:', error);
      // Default to food photo on error
      return {
        intent: INTENTS.FOOD_PHOTO,
        confidence: 0.5,
      };
    }
  }

  /**
   * Check if text looks like food description
   * @param {string} text - Text to check
   * @returns {boolean} Is likely food
   */
  looksLikeFood(text) {
    // Check for food indicators
    const hasFood = FOOD_INDICATORS.some((food) => text.includes(food));
    
    // Check for common food patterns
    const foodPatterns = [
      /\d+\s*(porsi|piring|mangkok|centong|potong|butir|bungkus)/i,
      /makan\s+(pagi|siang|malam|sore)/i,
      /\+\s*\w+/, // "nasi + ayam" pattern
    ];
    
    const hasPattern = foodPatterns.some((pattern) => pattern.test(text));
    
    return hasFood || hasPattern;
  }

  /**
   * Check if text is a question
   * @param {string} text - Text to check
   * @returns {boolean} Is question
   */
  isQuestion(text) {
    const questionIndicators = [
      '?',
      'apa ',
      'apakah',
      'bagaimana',
      'gimana',
      'kenapa',
      'mengapa',
      'kapan',
      'dimana',
      'berapa',
      'siapa',
      'mana ',
      'boleh',
      'bisa',
      'sebaiknya',
      'lebih baik',
    ];

    return questionIndicators.some((indicator) => text.includes(indicator));
  }

  /**
   * Check if message is a confirmation
   * @param {string} content - Message content
   * @returns {boolean} Is confirmation
   */
  isConfirmation(content) {
    const confirmWords = [
      'ya',
      'yes',
      'iya',
      'ok',
      'oke',
      'catat',
      'simpan',
      'save',
      'log',
      'setuju',
      'benar',
      'betul',
    ];

    const lowerContent = content.toLowerCase().trim();
    return confirmWords.some((word) => lowerContent === word || lowerContent.startsWith(word + ' '));
  }

  /**
   * Check if message is a rejection
   * @param {string} content - Message content
   * @returns {boolean} Is rejection
   */
  isRejection(content) {
    const rejectWords = [
      'tidak',
      'no',
      'nggak',
      'gak',
      'jangan',
      'batal',
      'cancel',
      'skip',
      'lewat',
    ];

    const lowerContent = content.toLowerCase().trim();
    return rejectWords.some((word) => lowerContent === word || lowerContent.startsWith(word + ' '));
  }
}

// Export singleton instance
module.exports = new RouterAgent();

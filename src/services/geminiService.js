/**
 * Sadar Body - Gemini AI Service
 * Wrapper for Google Gemini API calls
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { env } = require('../config/env');
const logger = require('../utils/logger');
const { retry } = require('../utils/retry');

class GeminiService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(env.geminiApiKey);
    // Updated to Gemini 2.5 Flash as per 2026 docs (Price-performance balance)
    this.textModel = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });
    this.visionModel = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });
    
    // Generation config for consistent outputs
    this.generationConfig = {
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 4096,
      responseMimeType: 'application/json',
    };
  }

  /**
   * Generate text response from prompt
   * @param {string} prompt - The prompt to send
   * @returns {Promise<string>} Generated text
   */
  async generateText(prompt) {
    return retry(async () => {
      try {
        logger.debug('Generating text response...');
        
        const result = await this.textModel.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: this.generationConfig,
        });

        const response = result.response;
        const text = response.text();
        
        logger.debug('Text generation successful');
        return text;
      } catch (error) {
        logger.error('Gemini text generation error:', error);
        throw error;
      }
    }, 5, 2000);
  }

  /**
   * Analyze image with optional prompt
   * @param {Buffer} imageBuffer - Image data as buffer
   * @param {string} prompt - Analysis prompt
   * @returns {Promise<string>} Analysis result
   */
  async analyzeImage(imageBuffer, prompt) {
    return retry(async () => {
      try {
        logger.debug('Analyzing image...');

        // Convert buffer to base64
        const base64Image = imageBuffer.toString('base64');
        
        // Determine mime type (default to jpeg)
        const mimeType = this.detectMimeType(imageBuffer) || 'image/jpeg';

        const imagePart = {
          inlineData: {
            data: base64Image,
            mimeType: mimeType,
          },
        };

        const result = await this.visionModel.generateContent({
          contents: [
            {
              role: 'user',
              parts: [
                imagePart,
                { text: prompt },
              ],
            },
          ],
          generationConfig: this.generationConfig,
        });

        const response = result.response;
        const text = response.text();
        
        logger.debug('Image analysis successful');
        return text;
      } catch (error) {
        logger.error('Gemini image analysis error:', error);
        throw error;
      }
    }, 5, 2000);
  }

  /**
   * Detect mime type from buffer
   * @param {Buffer} buffer - Image buffer
   * @returns {string} Mime type
   */
  detectMimeType(buffer) {
    // Check magic bytes
    if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
      return 'image/jpeg';
    }
    if (buffer[0] === 0x89 && buffer[1] === 0x50) {
      return 'image/png';
    }
    if (buffer[0] === 0x47 && buffer[1] === 0x49) {
      return 'image/gif';
    }
    if (buffer[0] === 0x52 && buffer[1] === 0x49) {
      return 'image/webp';
    }
    return 'image/jpeg'; // Default
  }

  /**
   * Chat with context (multi-turn conversation)
   * @param {Array} history - Chat history
   * @param {string} message - New message
   * @returns {Promise<string>} Response
   */
  async chat(history, message) {
    return retry(async () => {
      try {
        const chat = this.textModel.startChat({
          history: history.map((msg) => ({
            role: msg.role,
            parts: [{ text: msg.content }],
          })),
          generationConfig: this.generationConfig,
        });

        const result = await chat.sendMessage(message);
        const response = result.response;
        return response.text();
      } catch (error) {
        logger.error('Gemini chat error:', error);
        throw error;
      }
    }, 3, 1000);
  }

  /**
   * Classify image type (food, fridge, label, unknown)
   * @param {Buffer} imageBuffer - Image data
   * @returns {Promise<string>} Classification result
   */
  async classifyImage(imageBuffer) {
    const prompt = `Klasifikasikan gambar ini ke dalam SATU kategori berikut:
- "food" jika ini foto makanan jadi/siap makan
- "fridge" jika ini foto isi kulkas/bahan mentah/groceries
- "label" jika ini foto label nutrisi/kemasan makanan
- "unknown" jika tidak termasuk kategori di atas

PENTING: Jawab dengan SATU KATA saja (food/fridge/label/unknown), tanpa penjelasan.`;

    const result = await this.analyzeImage(imageBuffer, prompt);
    const classification = result.toLowerCase().trim();
    
    // Validate classification
    const validTypes = ['food', 'fridge', 'label', 'unknown'];
    if (validTypes.includes(classification)) {
      return classification;
    }
    
    // Try to extract from response
    for (const type of validTypes) {
      if (classification.includes(type)) {
        return type;
      }
    }
    
    return 'unknown';
  }
}

// Export singleton instance
module.exports = new GeminiService();

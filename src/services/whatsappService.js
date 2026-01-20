/**
 * Sadar Body - WhatsApp Service
 * Handles WhatsApp connection and message handling
 */

const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { env } = require('../config/env');
const logger = require('../utils/logger');

class WhatsAppService {
  constructor() {
    this.client = null;
    this.isReady = false;
    this.messageHandler = null;
  }

  /**
   * Initialize WhatsApp client
   * @param {Function} messageHandler - Handler for incoming messages
   */
  async init(messageHandler) {
    this.messageHandler = messageHandler;

    this.client = new Client({
      authStrategy: new LocalAuth({
        dataPath: env.waSessionPath,
      }),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
        ],
      },
      webVersionCache: {
        type: 'remote',
        remotePath: 'https://raw.githubusercontent.com/AkashRajpurohit/wwebjs-version-info/main/versions/cache.json',
      },
    });

    this.setupEventHandlers();
    
    logger.info('Initializing WhatsApp client...');
    await this.client.initialize();
  }

  /**
   * Setup event handlers for WhatsApp client
   */
  setupEventHandlers() {
    // QR Code event
    this.client.on('qr', (qr) => {
      logger.info('QR Code received. Scan with WhatsApp:');
      qrcode.generate(qr, { small: true });
      console.log('\n');
    });

    // Ready event
    this.client.on('ready', () => {
      this.isReady = true;
      logger.info('✅ WhatsApp client is ready!');
      logger.info(`📱 Connected as: ${this.client.info.pushname}`);
    });

    // Authentication success
    this.client.on('authenticated', () => {
      logger.info('✅ WhatsApp authenticated');
    });

    // Authentication failure
    this.client.on('auth_failure', (msg) => {
      logger.error('❌ WhatsApp authentication failed:', msg);
    });

    // Disconnection
    this.client.on('disconnected', (reason) => {
      this.isReady = false;
      logger.warn('WhatsApp disconnected:', reason);
    });

    // Message event
    this.client.on('message', async (msg) => {
      await this.handleIncomingMessage(msg);
    });

    // Message creation (includes own messages)
    this.client.on('message_create', async (msg) => {
      // Only handle messages from others (not self)
      if (msg.fromMe) return;
    });
  }

  /**
   * Handle incoming message
   * @param {Object} msg - WhatsApp message object
   */
  async handleIncomingMessage(msg) {
    try {
      // Ignore group messages and status updates
      if (msg.from.includes('@g.us') || msg.from === 'status@broadcast') {
        return;
      }

      const userId = msg.from;
      const content = msg.body || '';
      const hasMedia = msg.hasMedia;

      logger.info(`📩 Message from ${userId}: ${content.substring(0, 50)}...`);

      let messageData = {
        userId,
        content,
        hasMedia,
        type: 'text',
        timestamp: new Date(msg.timestamp * 1000),
        messageId: msg.id._serialized,
      };

      // Handle media
      if (hasMedia) {
        try {
          const media = await msg.downloadMedia();
          if (media) {
            messageData.type = media.mimetype.split('/')[0]; // 'image', 'audio', etc.
            messageData.mediaBuffer = Buffer.from(media.data, 'base64');
            messageData.mimetype = media.mimetype;
          }
        } catch (mediaError) {
          logger.error('Failed to download media:', mediaError);
          messageData.type = 'text';
          messageData.hasMedia = false;
        }
      }

      // Process through message handler
      if (this.messageHandler) {
        const response = await this.messageHandler(messageData);
        if (response) {
          // Use client.sendMessage for better stability
          await this.sendMessage(userId, response);
        }
      }
    } catch (error) {
      logger.error('Error handling message:', error);
      try {
        await this.sendMessage(msg.from, '❌ Maaf, terjadi error. Coba lagi ya!');
      } catch (e) {
        logger.error('Failed to send error message');
      }
    }
  }

  /**
   * Send text message
   * @param {string} to - Recipient ID
   * @param {string} message - Message text
   */
  async sendMessage(to, message) {
    try {
      if (!this.isReady) {
        logger.warn('WhatsApp client not ready, message not sent');
        return false;
      }

      // Use client.sendMessage as per official docs
      await this.client.sendMessage(to, message);
      logger.debug(`📤 Message sent to ${to}`);
      return true;
    } catch (error) {
      logger.error('Failed to send message:', error.message);
      return false;
    }
  }

  /**
   * Send image with caption
   * @param {string} to - Recipient ID
   * @param {Buffer} imageBuffer - Image data
   * @param {string} caption - Image caption
   */
  async sendImage(to, imageBuffer, caption = '') {
    try {
      if (!this.isReady) {
        logger.warn('WhatsApp client not ready');
        return false;
      }

      const media = new MessageMedia(
        'image/png',
        imageBuffer.toString('base64')
      );
      await this.client.sendMessage(to, media, { caption });
      logger.debug(`📤 Image sent to ${to}`);
      return true;
    } catch (error) {
      logger.error('Failed to send image:', error);
      return false;
    }
  }

  /**
   * Send message to multiple users
   * @param {Array<string>} userIds - Array of user IDs
   * @param {string} message - Message text
   */
  async broadcastMessage(userIds, message) {
    const results = [];
    for (const userId of userIds) {
      const success = await this.sendMessage(userId, message);
      results.push({ userId, success });
      // Add delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    return results;
  }

  /**
   * Get client info
   */
  getClientInfo() {
    if (!this.isReady) return null;
    return {
      name: this.client.info.pushname,
      phone: this.client.info.wid.user,
      platform: this.client.info.platform,
    };
  }

  /**
   * Check if client is ready
   */
  isClientReady() {
    return this.isReady;
  }

  /**
   * Logout and destroy session
   */
  async logout() {
    try {
      await this.client.logout();
      this.isReady = false;
      logger.info('WhatsApp logged out');
    } catch (error) {
      logger.error('Failed to logout:', error);
    }
  }

  /**
   * Destroy client
   */
  async destroy() {
    try {
      await this.client.destroy();
      this.isReady = false;
      logger.info('WhatsApp client destroyed');
    } catch (error) {
      logger.error('Failed to destroy client:', error);
    }
  }
}

// Export singleton instance
module.exports = new WhatsAppService();

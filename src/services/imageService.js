/**
 * Sadar Body - Image Processing Service
 * Handles image optimization and processing
 */

const sharp = require('sharp');
const logger = require('../utils/logger');

class ImageService {
  constructor() {
    this.maxWidth = 1024;
    this.maxHeight = 1024;
    this.quality = 80;
  }

  /**
   * Optimize image for API processing
   * @param {Buffer} imageBuffer - Original image buffer
   * @returns {Promise<Buffer>} Optimized image buffer
   */
  async optimizeForAnalysis(imageBuffer) {
    try {
      const optimized = await sharp(imageBuffer)
        .resize(this.maxWidth, this.maxHeight, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .jpeg({ quality: this.quality })
        .toBuffer();

      logger.debug(
        `Image optimized: ${imageBuffer.length} -> ${optimized.length} bytes`
      );
      return optimized;
    } catch (error) {
      logger.error('Image optimization failed:', error);
      // Return original if optimization fails
      return imageBuffer;
    }
  }

  /**
   * Get image metadata
   * @param {Buffer} imageBuffer - Image buffer
   * @returns {Promise<Object>} Image metadata
   */
  async getMetadata(imageBuffer) {
    try {
      const metadata = await sharp(imageBuffer).metadata();
      return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: imageBuffer.length,
      };
    } catch (error) {
      logger.error('Failed to get image metadata:', error);
      return null;
    }
  }

  /**
   * Convert image to specific format
   * @param {Buffer} imageBuffer - Original image
   * @param {string} format - Target format (jpeg, png, webp)
   * @returns {Promise<Buffer>} Converted image
   */
  async convert(imageBuffer, format = 'jpeg') {
    try {
      let converter = sharp(imageBuffer);

      switch (format) {
        case 'png':
          converter = converter.png();
          break;
        case 'webp':
          converter = converter.webp({ quality: this.quality });
          break;
        case 'jpeg':
        default:
          converter = converter.jpeg({ quality: this.quality });
          break;
      }

      return converter.toBuffer();
    } catch (error) {
      logger.error('Image conversion failed:', error);
      return imageBuffer;
    }
  }

  /**
   * Create thumbnail
   * @param {Buffer} imageBuffer - Original image
   * @param {number} size - Thumbnail size
   * @returns {Promise<Buffer>} Thumbnail buffer
   */
  async createThumbnail(imageBuffer, size = 200) {
    try {
      return sharp(imageBuffer)
        .resize(size, size, { fit: 'cover' })
        .jpeg({ quality: 70 })
        .toBuffer();
    } catch (error) {
      logger.error('Thumbnail creation failed:', error);
      return imageBuffer;
    }
  }

  /**
   * Validate image
   * @param {Buffer} imageBuffer - Image buffer
   * @returns {Promise<boolean>} Is valid image
   */
  async isValidImage(imageBuffer) {
    try {
      const metadata = await sharp(imageBuffer).metadata();
      return metadata && metadata.width > 0 && metadata.height > 0;
    } catch (error) {
      return false;
    }
  }
}

// Export singleton instance
module.exports = new ImageService();

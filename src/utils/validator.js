/**
 * Sadar Body - Input Validators
 * Validates user inputs and sanitizes data
 */

/**
 * Validate phone number format
 * @param {string} phone - Phone number
 * @returns {boolean} Is valid
 */
function isValidPhoneNumber(phone) {
  // Indonesian phone format: 62xxxxxxxxxx
  const pattern = /^62\d{9,13}@c\.us$/;
  return pattern.test(phone);
}

/**
 * Validate date string
 * @param {string} dateStr - Date string
 * @returns {boolean} Is valid
 */
function isValidDate(dateStr) {
  const date = new Date(dateStr);
  return date instanceof Date && !isNaN(date);
}

/**
 * Validate nutrition data
 * @param {Object} data - Nutrition data
 * @returns {Object} Validation result
 */
function validateNutritionData(data) {
  const errors = [];

  if (!data.foods || !Array.isArray(data.foods)) {
    errors.push('foods must be an array');
  }

  if (!data.total || typeof data.total !== 'object') {
    errors.push('total must be an object');
  }

  if (data.foods && data.foods.length > 0) {
    data.foods.forEach((food, index) => {
      if (!food.name) {
        errors.push(`food[${index}] must have a name`);
      }
      if (typeof food.calories !== 'number' || food.calories < 0) {
        errors.push(`food[${index}].calories must be a non-negative number`);
      }
    });
  }

  if (data.total) {
    if (typeof data.total.calories !== 'number' || data.total.calories < 0) {
      errors.push('total.calories must be a non-negative number');
    }
  }

  if (data.healthScore !== undefined) {
    if (typeof data.healthScore !== 'number' || data.healthScore < 1 || data.healthScore > 10) {
      errors.push('healthScore must be a number between 1 and 10');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate budget input
 * @param {number} budget - Budget amount
 * @returns {Object} Validation result
 */
function validateBudget(budget) {
  const errors = [];

  if (typeof budget !== 'number') {
    errors.push('budget must be a number');
  }

  if (budget < 0) {
    errors.push('budget must be non-negative');
  }

  if (budget > 10000000) {
    errors.push('budget seems too high');
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: Math.max(0, Math.min(budget, 10000000)),
  };
}

/**
 * Validate user settings
 * @param {Object} settings - User settings
 * @returns {Object} Validation result
 */
function validateUserSettings(settings) {
  const errors = [];

  if (settings.targetCalories !== undefined) {
    if (typeof settings.targetCalories !== 'number' || settings.targetCalories < 500 || settings.targetCalories > 10000) {
      errors.push('targetCalories must be between 500 and 10000');
    }
  }

  if (settings.targetProtein !== undefined) {
    if (typeof settings.targetProtein !== 'number' || settings.targetProtein < 0 || settings.targetProtein > 500) {
      errors.push('targetProtein must be between 0 and 500');
    }
  }

  if (settings.goal !== undefined) {
    const validGoals = ['cutting', 'bulking', 'maintenance'];
    if (!validGoals.includes(settings.goal)) {
      errors.push(`goal must be one of: ${validGoals.join(', ')}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Sanitize string input
 * @param {string} input - Input string
 * @param {number} maxLength - Maximum length
 * @returns {string} Sanitized string
 */
function sanitizeString(input, maxLength = 1000) {
  if (typeof input !== 'string') {
    return '';
  }

  return input
    .trim()
    .substring(0, maxLength)
    .replace(/[<>]/g, ''); // Remove potential HTML tags
}

/**
 * Validate meal type
 * @param {string} mealType - Meal type
 * @returns {boolean} Is valid
 */
function isValidMealType(mealType) {
  const validTypes = [
    'Sarapan',
    'Makan Siang',
    'Snack',
    'Makan Malam',
    'Snack Malam',
  ];
  return validTypes.includes(mealType);
}

/**
 * Validate image buffer
 * @param {Buffer} buffer - Image buffer
 * @returns {Object} Validation result
 */
function validateImageBuffer(buffer) {
  const errors = [];

  if (!Buffer.isBuffer(buffer)) {
    errors.push('Input must be a Buffer');
    return { valid: false, errors };
  }

  // Check minimum size (1KB)
  if (buffer.length < 1024) {
    errors.push('Image too small');
  }

  // Check maximum size (10MB)
  if (buffer.length > 10 * 1024 * 1024) {
    errors.push('Image too large (max 10MB)');
  }

  // Check for common image headers
  const jpegHeader = Buffer.from([0xff, 0xd8, 0xff]);
  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
  const webpHeader = Buffer.from('RIFF');

  const isJpeg = buffer.slice(0, 3).equals(jpegHeader);
  const isPng = buffer.slice(0, 4).equals(pngHeader);
  const isWebp = buffer.slice(0, 4).equals(webpHeader);

  if (!isJpeg && !isPng && !isWebp) {
    errors.push('Unsupported image format (use JPEG, PNG, or WebP)');
  }

  return {
    valid: errors.length === 0,
    errors,
    format: isJpeg ? 'jpeg' : isPng ? 'png' : isWebp ? 'webp' : 'unknown',
    size: buffer.length,
  };
}

module.exports = {
  isValidPhoneNumber,
  isValidDate,
  validateNutritionData,
  validateBudget,
  validateUserSettings,
  sanitizeString,
  isValidMealType,
  validateImageBuffer,
};

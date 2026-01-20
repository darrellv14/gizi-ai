/**
 * Sadar Body - Response Parser Utility
 * Parses AI responses and extracts structured data
 */

const logger = require('./logger');

/**
 * Parse JSON from AI response
 * @param {string} response - Raw AI response
 * @returns {Object|null} Parsed JSON or null
 */
function parseJSON(response) {
  try {
    // Clean up markdown code blocks if present
    let cleanResponse = response.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
    
    // Try to find JSON in the cleaned response
    const jsonMatch = cleanResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    // Try parsing the cleaned response directly
    return JSON.parse(cleanResponse);
  } catch (error) {
    logger.debug('Failed to parse JSON from response', { error: error.message });
    return null;
  }
}

/**
 * Parse food analysis response
 * @param {string} response - AI response
 * @returns {Object} Parsed food data
 */
function parseFoodAnalysis(response) {
  const parsed = parseJSON(response);
  
  if (!parsed) {
    return {
      success: false,
      error: 'Failed to parse response',
      raw: response,
    };
  }

  // Validate required fields
  if (!parsed.foods || !parsed.total) {
    return {
      success: false,
      error: 'Invalid response structure',
      raw: response,
    };
  }

  // Ensure numeric values
  parsed.foods = parsed.foods.map((food) => ({
    name: food.name || 'Unknown',
    portion: food.portion || '1 porsi',
    calories: parseFloat(food.calories) || 0,
    protein: parseFloat(food.protein) || 0,
    carbs: parseFloat(food.carbs) || 0,
    fat: parseFloat(food.fat) || 0,
  }));

  parsed.total = {
    calories: parseFloat(parsed.total.calories) || 0,
    protein: parseFloat(parsed.total.protein) || 0,
    carbs: parseFloat(parsed.total.carbs) || 0,
    fat: parseFloat(parsed.total.fat) || 0,
  };

  parsed.healthScore = Math.min(10, Math.max(1, parseInt(parsed.healthScore) || 5));

  return {
    success: true,
    data: parsed,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Parse label analysis response
 * @param {string} response - AI response
 * @returns {Object} Parsed label data
 */
function parseLabelAnalysis(response) {
  const parsed = parseJSON(response);

  if (!parsed) {
    return {
      success: false,
      error: 'Failed to parse label',
      raw: response,
    };
  }

  return {
    success: true,
    data: {
      productName: parsed.productName || 'Unknown Product',
      servingSize: parsed.servingSize || 'N/A',
      nutritionPer100g: {
        calories: parseFloat(parsed.nutritionPer100g?.calories) || 0,
        protein: parseFloat(parsed.nutritionPer100g?.protein) || 0,
        carbs: parseFloat(parsed.nutritionPer100g?.carbs) || 0,
        sugar: parseFloat(parsed.nutritionPer100g?.sugar) || 0,
        fat: parseFloat(parsed.nutritionPer100g?.fat) || 0,
        saturatedFat: parseFloat(parsed.nutritionPer100g?.saturatedFat) || 0,
        sodium: parseFloat(parsed.nutritionPer100g?.sodium) || 0,
        fiber: parseFloat(parsed.nutritionPer100g?.fiber) || 0,
      },
      ingredients: parsed.ingredients || [],
      warnings: parsed.warnings || [],
      healthScore: Math.min(10, Math.max(1, parseInt(parsed.healthScore) || 5)),
      verdict: parsed.verdict || '',
    },
  };
}

/**
 * Parse fridge analysis response
 * @param {string} response - AI response
 * @returns {Object} Parsed ingredients data
 */
function parseFridgeAnalysis(response) {
  const parsed = parseJSON(response);

  if (!parsed) {
    return {
      success: false,
      ingredients: [],
      notes: 'Failed to analyze fridge contents',
    };
  }

  return {
    success: true,
    ingredients: (parsed.ingredients || []).map((ing) => ({
      name: ing.name || 'Unknown',
      category: ing.category || 'other',
      condition: ing.condition || 'ok',
    })),
    notes: parsed.notes || '',
  };
}

/**
 * Extract number from text
 * @param {string} text - Text containing number
 * @returns {number|null} Extracted number
 */
function extractNumber(text) {
  const match = text.match(/[\d.,]+/);
  if (match) {
    return parseFloat(match[0].replace(',', '.'));
  }
  return null;
}

/**
 * Extract budget from user message
 * @param {string} message - User message
 * @returns {number} Budget in rupiah
 */
function extractBudget(message) {
  const lowerMessage = message.toLowerCase();
  
  // Try to find number
  const match = lowerMessage.match(/(\d+(?:[.,]\d+)?)\s*(k|rb|ribu|jt|juta)?/i);
  
  if (match) {
    let amount = parseFloat(match[1].replace(',', '.'));
    const multiplier = match[2]?.toLowerCase();
    
    if (multiplier === 'k' || multiplier === 'rb' || multiplier === 'ribu') {
      amount *= 1000;
    } else if (multiplier === 'jt' || multiplier === 'juta') {
      amount *= 1000000;
    }
    
    return Math.round(amount);
  }
  
  return 15000; // Default budget
}

module.exports = {
  parseJSON,
  parseFoodAnalysis,
  parseLabelAnalysis,
  parseFridgeAnalysis,
  extractNumber,
  extractBudget,
};

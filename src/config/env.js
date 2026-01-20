/**
 * Sadar Body - Environment Configuration
 * Loads and validates environment variables
 */

require('dotenv').config();

const env = {
  // Node environment
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: process.env.NODE_ENV === 'development',
  isProd: process.env.NODE_ENV === 'production',

  // Google Gemini
  geminiApiKey: process.env.GEMINI_API_KEY,

  // Google Sheets
  googleSheetsId: process.env.GOOGLE_SHEETS_ID,
  googleServiceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
  googlePrivateKey: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),

  // App Settings
  logLevel: process.env.LOG_LEVEL || 'info',
  timezone: process.env.TIMEZONE || 'Asia/Jakarta',

  // WhatsApp
  waSessionPath: process.env.WA_SESSION_PATH || './.wwebjs_auth',

  // Default Nutrition Targets
  defaults: {
    calories: parseInt(process.env.DEFAULT_CALORIES) || 2000,
    protein: parseInt(process.env.DEFAULT_PROTEIN) || 50,
    carbs: parseInt(process.env.DEFAULT_CARBS) || 250,
    fat: parseInt(process.env.DEFAULT_FAT) || 65,
  },
};

/**
 * Validate required environment variables
 */
function validateEnv() {
  const required = ['GEMINI_API_KEY', 'GOOGLE_SHEETS_ID'];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:');
    missing.forEach((key) => console.error(`   - ${key}`));
    console.error('\nPlease check your .env file');
    return false;
  }

  console.log('✅ Environment variables validated');
  return true;
}

module.exports = { env, validateEnv };

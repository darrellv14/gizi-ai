/**
 * Sadar Body - Application Constants
 */

// Intent types for Router Agent
const INTENTS = {
  FOOD_PHOTO: 'food_photo',
  FOOD_TEXT: 'food_text',
  TRACK_MEAL: 'track_meal',
  VIEW_TODAY: 'view_today',
  VIEW_WEEKLY: 'view_weekly',
  CONSULTATION: 'consultation',
  BUDGET_MEAL: 'budget_meal',
  FRIDGE_SCAN: 'fridge_scan',
  LABEL_SCAN: 'label_scan',
  SET_TARGET: 'set_target',
  HELP: 'help',
  UNKNOWN: 'unknown',
};

// User states for conversation flow
const USER_STATES = {
  IDLE: 'idle',
  AWAITING_CONFIRMATION: 'awaiting_confirmation',
  AWAITING_MEAL_TYPE: 'awaiting_meal_type',
  AWAITING_BUDGET: 'awaiting_budget',
  AWAITING_TARGET: 'awaiting_target',
  ONBOARDING: 'onboarding',
};

// Meal types
const MEAL_TYPES = {
  BREAKFAST: 'Sarapan',
  LUNCH: 'Makan Siang',
  SNACK: 'Snack',
  DINNER: 'Makan Malam',
  MIDNIGHT_SNACK: 'Snack Malam',
};

// Health score thresholds
const HEALTH_SCORE = {
  GOOD: { min: 7, emoji: '🟢', label: 'Sehat' },
  MODERATE: { min: 4, emoji: '🟡', label: 'Sedang' },
  POOR: { min: 0, emoji: '🔴', label: 'Kurang Sehat' },
};

// Sheet names in Google Sheets
const SHEETS = {
  USERS: 'Users',
  DAILY_LOG: 'DailyLog',
  WEEKLY_REPORTS: 'WeeklyReports',
};

// Error types
const ERROR_TYPES = {
  AI_ERROR: 'ai_error',
  SHEETS_ERROR: 'sheets_error',
  WHATSAPP_ERROR: 'whatsapp_error',
  PARSE_ERROR: 'parse_error',
  VALIDATION_ERROR: 'validation_error',
  RATE_LIMIT: 'rate_limit',
};

// Keywords for intent detection
const INTENT_KEYWORDS = {
  TRACK_MEAL: [
    'catat',
    'log',
    'simpan',
    'save',
    'record',
    'tambah',
    'masukin',
    'input',
  ],
  VIEW_TODAY: [
    'hari ini',
    'today',
    'berapa kalori',
    'sudah makan apa',
    'progress',
    'total hari ini',
    'asupan hari ini',
  ],
  VIEW_WEEKLY: [
    'minggu ini',
    'weekly',
    'rekap',
    'laporan',
    'report',
    'mingguan',
    '7 hari',
  ],
  CONSULTATION: [
    'tanya',
    'apakah',
    'boleh',
    'bagaimana',
    'kenapa',
    'apa bedanya',
    'mana lebih',
    'gimana',
    'apa itu',
    'jelaskan',
    'tips',
    'saran',
  ],
  BUDGET_MEAL: [
    'budget',
    'murah',
    'hemat',
    'terjangkau',
    'rupiah',
    'rp',
    'ribu',
    'harga',
    'ekonomis',
  ],
  FRIDGE_SCAN: [
    'kulkas',
    'fridge',
    'bahan',
    'masak apa',
    'ada bahan',
    'ingredients',
  ],
  LABEL_SCAN: [
    'label',
    'kemasan',
    'nutrition facts',
    'komposisi',
    'kandungan',
    'packaging',
  ],
  SET_TARGET: [
    'target',
    'goal',
    'tujuan',
    'set kalori',
    'atur target',
    'ubah target',
  ],
  HELP: [
    'help',
    'bantuan',
    'cara pakai',
    'menu',
    '/start',
    'mulai',
    'halo',
    'hai',
    'hi',
  ],
};

// Food indicators for text classification
const FOOD_INDICATORS = [
  'nasi',
  'ayam',
  'ikan',
  'sayur',
  'buah',
  'mie',
  'roti',
  'telur',
  'tempe',
  'tahu',
  'daging',
  'goreng',
  'rebus',
  'rendang',
  'soto',
  'bakso',
  'sate',
  'gado',
  'pecel',
  'sop',
  'sup',
  'noodle',
  'rice',
  'chicken',
  'fish',
  'meat',
  'egg',
  'vegetable',
  'fruit',
  'sambal',
  'kecap',
  'santan',
  'geprek',
  'bakar',
  'kukus',
  'tumis',
  'rawon',
  'gudeg',
  'opor',
  'lodeh',
  'lalapan',
  'es',
  'jus',
  'kopi',
  'teh',
  'susu',
  'indomie',
  'mie ayam',
  'bakmi',
  'kwetiau',
  'bihun',
  'martabak',
  'gorengan',
  'kentang',
  'singkong',
  'ubi',
];

// Price reference for budget calculations (January 2026)
const PRICE_REFERENCE = {
  // Warteg/Kantin prices
  nasi_putih: { price: 3000, per: '1 porsi', calories: 200, protein: 4 },
  ayam_goreng: { price: 10000, per: '1 potong', calories: 250, protein: 20 },
  ayam_bakar: { price: 12000, per: '1 potong', calories: 220, protein: 22 },
  telur_dadar: { price: 4000, per: '1 butir', calories: 150, protein: 7 },
  telur_ceplok: { price: 4000, per: '1 butir', calories: 90, protein: 6 },
  telur_rebus: { price: 3000, per: '1 butir', calories: 70, protein: 6 },
  tempe_goreng: { price: 2000, per: '2 potong', calories: 150, protein: 10 },
  tempe_orek: { price: 3000, per: '1 porsi', calories: 180, protein: 12 },
  tahu_goreng: { price: 2000, per: '2 potong', calories: 120, protein: 8 },
  sayur_bayam: { price: 3000, per: '1 porsi', calories: 30, protein: 2 },
  sayur_kangkung: { price: 3000, per: '1 porsi', calories: 25, protein: 2 },
  sayur_sop: { price: 4000, per: '1 porsi', calories: 50, protein: 3 },
  sayur_lodeh: { price: 4000, per: '1 porsi', calories: 80, protein: 3 },
  ikan_goreng: { price: 10000, per: '1 ekor kecil', calories: 200, protein: 18 },
  daging_sapi: { price: 15000, per: '1 porsi', calories: 250, protein: 25 },
  sambal: { price: 1000, per: '1 sendok', calories: 20, protein: 0 },
  kerupuk: { price: 1000, per: '2 buah', calories: 50, protein: 1 },
  // Minimarket
  nasi_kotak: { price: 15000, per: '1 box', calories: 500, protein: 15 },
  roti_tawar: { price: 15000, per: '1 bungkus', calories: 80, protein: 3 },
  susu_uht: { price: 5000, per: '250ml', calories: 120, protein: 6 },
  yogurt: { price: 8000, per: '1 cup', calories: 100, protein: 5 },
};

// Emoji mappings
const EMOJIS = {
  meals: {
    Sarapan: '🌅',
    'Makan Siang': '☀️',
    Snack: '🍪',
    'Makan Malam': '🌙',
    'Snack Malam': '🌃',
  },
  nutrients: {
    calories: '🔥',
    protein: '💪',
    carbs: '🍚',
    fat: '🧈',
    sugar: '🍬',
    sodium: '🧂',
    fiber: '🥬',
  },
  categories: {
    protein: '🥩',
    sayur: '🥬',
    buah: '🍎',
    dairy: '🥛',
    grain: '🌾',
    other: '📦',
  },
  warnings: {
    high_sugar: '🍬',
    high_sodium: '🧂',
    high_fat: '🧈',
    additive: '🧪',
    allergen: '⚠️',
  },
  medals: ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'],
};

module.exports = {
  INTENTS,
  USER_STATES,
  MEAL_TYPES,
  HEALTH_SCORE,
  SHEETS,
  ERROR_TYPES,
  INTENT_KEYWORDS,
  FOOD_INDICATORS,
  PRICE_REFERENCE,
  EMOJIS,
};

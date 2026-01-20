/**
 * Sadar Body - Message Formatter Utility
 * Formats data into WhatsApp-friendly messages
 */

const { EMOJIS, HEALTH_SCORE } = require('../config/constants');

/**
 * Format food analysis result for WhatsApp
 * @param {Object} result - Analysis result
 * @returns {string} Formatted message
 */
function formatFoodAnalysis(result) {
  if (!result.success) {
    return '❌ Maaf, gagal menganalisis makanan. Coba lagi ya!';
  }

  const { data } = result;
  let message = '🍽️ *ANALISIS MAKANAN*\n\n';

  // List foods
  data.foods.forEach((food, i) => {
    message += `${i + 1}. *${food.name}*\n`;
    message += `   📏 Porsi: ${food.portion}\n`;
    message += `   🔥 ${food.calories} kkal | 💪 ${food.protein}g protein\n\n`;
  });

  // Total
  message += '━━━━━━━━━━━━━━━━━\n';
  message += '*TOTAL NUTRISI:*\n';
  message += `🔥 Kalori: *${data.total.calories}* kkal\n`;
  message += `💪 Protein: *${data.total.protein}*g\n`;
  message += `🍚 Karbo: *${data.total.carbs}*g\n`;
  message += `🧈 Lemak: *${data.total.fat}*g\n\n`;

  // Health Score
  const scoreInfo = getHealthScoreInfo(data.healthScore);
  message += `${scoreInfo.emoji} *Health Score:* ${data.healthScore}/10 (${scoreInfo.label})\n\n`;

  // Notes & Suggestions
  if (data.notes) {
    message += `📝 ${data.notes}\n`;
  }
  if (data.suggestions) {
    message += `💡 ${data.suggestions}\n`;
  }

  message += '\n_Ketik "catat" untuk simpan ke log harian_';

  return message;
}

/**
 * Format meal log confirmation
 * @param {Object} entry - Log entry
 * @returns {string} Formatted message
 */
function formatLogConfirmation(entry) {
  const mealEmoji = EMOJIS.meals[entry.mealType] || '🍽️';
  
  return `✅ *TERCATAT!*

${mealEmoji} ${entry.mealType} - ${entry.time}
🍽️ ${entry.foods}
🔥 ${entry.calories} kkal | 💪 ${entry.protein}g protein

_Ketik "hari ini" untuk lihat total konsumsi_`;
}

/**
 * Format today's summary
 * @param {Array} logs - Today's meal logs
 * @param {Object} totals - Total nutrients
 * @param {Object} targets - User targets
 * @returns {string} Formatted message
 */
function formatTodaySummary(logs, totals, targets) {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  let message = `📊 *KONSUMSI HARI INI*\n`;
  message += `📅 ${dateStr}\n\n`;

  // List all meals
  logs.forEach((log) => {
    const mealEmoji = EMOJIS.meals[log.mealType] || '🍽️';
    message += `${mealEmoji} *${log.mealType}* (${log.time})\n`;
    message += `   ${log.foods}\n`;
    message += `   🔥 ${log.calories} kkal\n\n`;
  });

  // Progress bars
  message += '━━━━━━━━━━━━━━━━━\n';
  message += '*PROGRESS HARI INI:*\n\n';

  message += formatProgressBar('Kalori', totals.calories, targets.calories, '🔥');
  message += formatProgressBar('Protein', totals.protein, targets.protein, '💪');
  message += formatProgressBar('Karbo', totals.carbs, targets.carbs, '🍚');
  message += formatProgressBar('Lemak', totals.fat, targets.fat, '🧈');

  // Remaining
  const remaining = targets.calories - totals.calories;
  if (remaining > 0) {
    message += `\n✨ Sisa budget: *${remaining} kkal*`;
  } else {
    message += `\n⚠️ Sudah melebihi target: *${Math.abs(remaining)} kkal*`;
  }

  return message;
}

/**
 * Format progress bar
 * @param {string} label - Nutrient label
 * @param {number} current - Current value
 * @param {number} target - Target value
 * @param {string} emoji - Emoji for the nutrient
 * @returns {string} Formatted progress bar
 */
function formatProgressBar(label, current, target, emoji) {
  const percentage = Math.min(Math.round((current / target) * 100), 100);
  const filled = Math.round(percentage / 10);
  const empty = 10 - filled;
  const bar = '█'.repeat(filled) + '░'.repeat(empty);

  return `${emoji} ${label}: ${current}/${target}\n   [${bar}] ${percentage}%\n\n`;
}

/**
 * Format weekly report
 * @param {Object} stats - Weekly statistics
 * @param {string} insights - AI insights
 * @returns {string} Formatted report
 */
function formatWeeklyReport(stats, insights) {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 7);

  const formatDate = (date) =>
    date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

  let report = `📊 *LAPORAN MINGGUAN*\n`;
  report += `📅 ${formatDate(start)} - ${formatDate(end)}\n\n`;

  // Tracking summary
  report += `📝 *Ringkasan:*\n`;
  report += `• ${stats.daysTracked} hari tracking\n`;
  report += `• ${stats.totalMeals} kali makan tercatat\n\n`;

  // Averages
  report += `📈 *Rata-rata Harian:*\n`;
  report += `🔥 Kalori: ${stats.averages.calories} kkal\n`;
  report += `💪 Protein: ${stats.averages.protein}g\n`;
  report += `🍚 Karbo: ${stats.averages.carbs}g\n`;
  report += `🧈 Lemak: ${stats.averages.fat}g\n\n`;

  // Health Score
  const scoreInfo = getHealthScoreInfo(stats.avgHealthScore);
  report += `${scoreInfo.emoji} *Health Score:* ${stats.avgHealthScore}/10\n\n`;

  // Top foods
  if (stats.topFoods && stats.topFoods.length > 0) {
    report += `🏆 *Makanan Tersering:*\n`;
    stats.topFoods.forEach((food, i) => {
      const medal = EMOJIS.medals[i] || `${i + 1}.`;
      report += `${medal} ${food[0]} (${food[1]}x)\n`;
    });
    report += '\n';
  }

  // Insights
  report += `━━━━━━━━━━━━━━━━━\n`;
  report += `💬 *Insight:*\n${insights}\n\n`;

  report += `_Terus semangat minggu depan! 💪_`;

  return report;
}

/**
 * Format label analysis result
 * @param {Object} result - Label analysis result
 * @returns {string} Formatted message
 */
function formatLabelAnalysis(result) {
  if (!result.success) {
    return '❌ Maaf, tidak bisa membaca label. Pastikan foto jelas dan fokus pada tabel nutrisi.';
  }

  const { data } = result;
  let message = `🏷️ *LABEL DETEKTIF*\n\n`;

  if (data.productName) {
    message += `📦 *${data.productName}*\n`;
  }
  message += `📏 Takaran saji: ${data.servingSize}\n\n`;

  // Nutrition info
  message += `📊 *Nilai Gizi:*\n`;
  const n = data.nutritionPer100g;
  message += `🔥 Kalori: ${n.calories} kkal\n`;
  message += `💪 Protein: ${n.protein}g\n`;
  message += `🍚 Karbo: ${n.carbs}g\n`;
  message += `🍬 Gula: ${n.sugar}g\n`;
  message += `🧈 Lemak: ${n.fat}g\n`;
  message += `🧂 Sodium: ${n.sodium}mg\n\n`;

  // Warnings
  if (data.warnings && data.warnings.length > 0) {
    message += `⚠️ *PERINGATAN:*\n`;
    data.warnings.forEach((w) => {
      const emoji = EMOJIS.warnings[w.type] || '⚠️';
      message += `${emoji} ${w.message}\n`;
    });
    message += '\n';
  }

  // Health Score
  const scoreInfo = getHealthScoreInfo(data.healthScore);
  message += `${scoreInfo.emoji} *Health Score:* ${data.healthScore}/10\n\n`;

  // Verdict
  if (data.verdict) {
    message += `📝 *Kesimpulan:*\n${data.verdict}`;
  }

  return message;
}

/**
 * Format fridge analysis result
 * @param {Object} ingredientsData - Detected ingredients
 * @param {string} recipes - Recipe suggestions
 * @returns {string} Formatted message
 */
function formatFridgeAnalysis(ingredientsData, recipes) {
  let message = `🧊 *VIRTUAL FRIDGE*\n\n`;

  message += `📦 *Bahan Terdeteksi:*\n`;
  ingredientsData.ingredients.forEach((ing) => {
    const emoji = EMOJIS.categories[ing.category] || '📦';
    const condition = ing.condition === 'hampir_busuk' ? ' ⚠️' : '';
    message += `${emoji} ${ing.name}${condition}\n`;
  });

  if (ingredientsData.notes) {
    message += `\n📝 ${ingredientsData.notes}\n`;
  }

  message += `\n━━━━━━━━━━━━━━━━━\n`;
  message += `👨‍🍳 *REKOMENDASI RESEP:*\n\n`;
  message += recipes;

  return message;
}

/**
 * Format budget meal recommendation
 * @param {string} recommendation - AI recommendation
 * @param {number} budget - Budget amount
 * @returns {string} Formatted message
 */
function formatBudgetMeal(recommendation, budget) {
  return `${recommendation}\n\n_Budget lain? Ketik: "budget [nominal]"_\n_Contoh: budget 20000_`;
}

/**
 * Format help message
 * @returns {string} Help message
 */
function formatHelpMessage() {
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

💬 *Tanya seputar gizi*
→ Tanya apa aja!

🎯 *Atur target*
→ Ketik: "target 1500 kalori"

_Mulai dengan kirim foto makananmu! 📸_`;
}

/**
 * Format no data message
 * @param {string} context - Context (today/weekly)
 * @returns {string} No data message
 */
function formatNoData(context) {
  if (context === 'weekly') {
    return `📊 *LAPORAN MINGGUAN*

📭 Belum ada data minggu ini.

Mulai tracking makananmu dengan mengirim foto atau ketik nama makanan!

_Kirim foto makanan untuk mulai →_`;
  }

  return `📭 Belum ada catatan makan hari ini.

Kirim foto atau tulis makananmu untuk mulai tracking!

_Kirim foto makanan untuk mulai →_`;
}

/**
 * Get health score info
 * @param {number} score - Health score
 * @returns {Object} Score info with emoji and label
 */
function getHealthScoreInfo(score) {
  if (score >= HEALTH_SCORE.GOOD.min) {
    return HEALTH_SCORE.GOOD;
  }
  if (score >= HEALTH_SCORE.MODERATE.min) {
    return HEALTH_SCORE.MODERATE;
  }
  return HEALTH_SCORE.POOR;
}

module.exports = {
  formatFoodAnalysis,
  formatLogConfirmation,
  formatTodaySummary,
  formatProgressBar,
  formatWeeklyReport,
  formatLabelAnalysis,
  formatFridgeAnalysis,
  formatBudgetMeal,
  formatHelpMessage,
  formatNoData,
  getHealthScoreInfo,
};

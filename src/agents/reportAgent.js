/**
 * Sadar Body - Report Agent
 * Generates weekly and custom period reports
 */

const sheetsService = require('../services/sheetsService');
const geminiService = require('../services/geminiService');
const prompts = require('../prompts/templates');
const { formatWeeklyReport, formatNoData } = require('../utils/formatter');
const logger = require('../utils/logger');

class ReportAgent {
  constructor() {
    this.name = 'ReportAgent';
  }

  /**
   * Generate weekly report for a user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Report data
   */
  async generateWeeklyReport(userId) {
    try {
      logger.info(`Generating weekly report for ${userId}`);

      // Calculate date range (last 7 days)
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);

      // Get logs for the period
      const logs = await sheetsService.getLogsInRange(userId, startDate, endDate);

      if (logs.length === 0) {
        return {
          success: true,
          hasData: false,
          message: formatNoData('weekly'),
        };
      }

      // Calculate statistics
      const stats = this.calculateStats(logs);

      // Get AI insights
      const insights = await this.getAIInsights(stats, logs);

      logger.info(`Weekly report generated: ${stats.daysTracked} days, ${stats.totalMeals} meals`);

      return {
        success: true,
        hasData: true,
        stats,
        insights,
        message: formatWeeklyReport(stats, insights),
      };
    } catch (error) {
      logger.error('Weekly report error:', error);
      return {
        success: false,
        error: 'Gagal membuat laporan mingguan',
        message: '❌ Maaf, gagal membuat laporan. Coba lagi ya!',
      };
    }
  }

  /**
   * Calculate statistics from logs
   * @param {Array} logs - Meal logs
   * @returns {Object} Statistics
   */
  calculateStats(logs) {
    // Group by date
    const byDate = {};
    logs.forEach((log) => {
      const date = log.date;
      if (!byDate[date]) {
        byDate[date] = {
          calories: 0,
          protein: 0,
          carbs: 0,
          fat: 0,
          meals: [],
          healthScores: [],
        };
      }
      byDate[date].calories += parseFloat(log.calories) || 0;
      byDate[date].protein += parseFloat(log.protein) || 0;
      byDate[date].carbs += parseFloat(log.carbs) || 0;
      byDate[date].fat += parseFloat(log.fat) || 0;
      byDate[date].meals.push(log.foods);
      if (log.healthScore) {
        byDate[date].healthScores.push(parseFloat(log.healthScore));
      }
    });

    // Calculate averages
    const days = Object.keys(byDate).length;
    const totals = Object.values(byDate).reduce(
      (acc, day) => ({
        calories: acc.calories + day.calories,
        protein: acc.protein + day.protein,
        carbs: acc.carbs + day.carbs,
        fat: acc.fat + day.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    // Count food frequencies
    const foodCount = {};
    logs.forEach((log) => {
      if (log.foods) {
        const foods = log.foods.split(', ');
        foods.forEach((food) => {
          const trimmed = food.trim();
          if (trimmed) {
            foodCount[trimmed] = (foodCount[trimmed] || 0) + 1;
          }
        });
      }
    });

    // Get top 5 foods
    const topFoods = Object.entries(foodCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // Calculate average health score
    const allHealthScores = logs
      .filter((log) => log.healthScore)
      .map((log) => parseFloat(log.healthScore));
    const avgHealthScore =
      allHealthScores.length > 0
        ? allHealthScores.reduce((a, b) => a + b, 0) / allHealthScores.length
        : 5;

    // Calculate daily breakdown for chart data
    const dailyBreakdown = Object.entries(byDate)
      .map(([date, data]) => ({
        date,
        ...data,
        avgHealthScore:
          data.healthScores.length > 0
            ? data.healthScores.reduce((a, b) => a + b, 0) / data.healthScores.length
            : 5,
      }))
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    // Find best and worst days
    const bestDay = dailyBreakdown.reduce(
      (best, day) => (day.avgHealthScore > (best?.avgHealthScore || 0) ? day : best),
      null
    );
    const worstDay = dailyBreakdown.reduce(
      (worst, day) =>
        day.avgHealthScore < (worst?.avgHealthScore || 10) ? day : worst,
      null
    );

    return {
      daysTracked: days,
      totalMeals: logs.length,
      averages: {
        calories: Math.round(totals.calories / days),
        protein: Math.round(totals.protein / days),
        carbs: Math.round(totals.carbs / days),
        fat: Math.round(totals.fat / days),
      },
      totals: {
        calories: Math.round(totals.calories),
        protein: Math.round(totals.protein),
        carbs: Math.round(totals.carbs),
        fat: Math.round(totals.fat),
      },
      topFoods,
      avgHealthScore: Math.round(avgHealthScore * 10) / 10,
      dailyBreakdown,
      bestDay,
      worstDay,
      consistency: this.calculateConsistency(dailyBreakdown),
    };
  }

  /**
   * Calculate tracking consistency score
   * @param {Array} dailyBreakdown - Daily data
   * @returns {number} Consistency score (0-100)
   */
  calculateConsistency(dailyBreakdown) {
    // Consistency based on number of days tracked in the week
    const daysTracked = dailyBreakdown.length;
    const baseScore = (daysTracked / 7) * 100;

    // Bonus for consecutive days
    let consecutiveBonus = 0;
    let currentStreak = 0;
    let maxStreak = 0;

    // Sort by date and check consecutive days
    const sorted = [...dailyBreakdown].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );

    for (let i = 0; i < sorted.length; i++) {
      if (i === 0) {
        currentStreak = 1;
      } else {
        const prevDate = new Date(sorted[i - 1].date);
        const currDate = new Date(sorted[i].date);
        const diffDays = (currDate - prevDate) / (1000 * 60 * 60 * 24);

        if (diffDays === 1) {
          currentStreak++;
        } else {
          currentStreak = 1;
        }
      }
      maxStreak = Math.max(maxStreak, currentStreak);
    }

    consecutiveBonus = maxStreak >= 5 ? 10 : maxStreak >= 3 ? 5 : 0;

    return Math.min(100, Math.round(baseScore + consecutiveBonus));
  }

  /**
   * Get AI-generated insights
   * @param {Object} stats - Statistics
   * @param {Array} logs - Raw logs
   * @returns {Promise<string>} Insights
   */
  async getAIInsights(stats, logs) {
    try {
      const prompt = prompts.weeklyInsights(stats);
      const insights = await geminiService.generateText(prompt);
      return insights;
    } catch (error) {
      logger.error('AI insights error:', error);
      return this.getFallbackInsights(stats);
    }
  }

  /**
   * Get fallback insights when AI fails
   * @param {Object} stats - Statistics
   * @returns {string} Fallback insights
   */
  getFallbackInsights(stats) {
    const insights = [];

    // Appreciation
    if (stats.daysTracked >= 5) {
      insights.push('💪 Hebat! Kamu konsisten tracking minggu ini.');
    } else if (stats.daysTracked >= 3) {
      insights.push('👍 Lumayan! Tingkatkan konsistensi minggu depan.');
    } else {
      insights.push('📝 Coba tracking lebih sering minggu depan ya!');
    }

    // Calorie insight
    if (stats.averages.calories > 2500) {
      insights.push('⚠️ Kalori harian cukup tinggi. Perhatikan porsi makan.');
    } else if (stats.averages.calories < 1200) {
      insights.push('⚠️ Kalori terlalu rendah. Pastikan makan cukup.');
    }

    // Protein insight
    if (stats.averages.protein < 40) {
      insights.push('💡 Tingkatkan asupan protein dengan telur, tempe, atau ayam.');
    }

    return insights.join('\n');
  }

  /**
   * Generate custom period report
   * @param {string} userId - User ID
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {Promise<Object>} Report data
   */
  async generateCustomReport(userId, startDate, endDate) {
    try {
      const logs = await sheetsService.getLogsInRange(userId, startDate, endDate);

      if (logs.length === 0) {
        return {
          success: true,
          hasData: false,
          message: formatNoData('custom'),
        };
      }

      const stats = this.calculateStats(logs);
      const insights = await this.getAIInsights(stats, logs);

      // Calculate period string
      const formatDate = (d) =>
        d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      const periodString = `${formatDate(startDate)} - ${formatDate(endDate)}`;

      return {
        success: true,
        hasData: true,
        stats,
        insights,
        period: periodString,
        message: this.formatCustomReport(stats, insights, periodString),
      };
    } catch (error) {
      logger.error('Custom report error:', error);
      return {
        success: false,
        message: '❌ Gagal membuat laporan. Coba lagi ya!',
      };
    }
  }

  /**
   * Format custom period report
   * @param {Object} stats - Statistics
   * @param {string} insights - AI insights
   * @param {string} period - Period string
   * @returns {string} Formatted report
   */
  formatCustomReport(stats, insights, period) {
    let report = `📊 *LAPORAN PERIODE*\n`;
    report += `📅 ${period}\n\n`;

    report += `📝 *Ringkasan:*\n`;
    report += `• ${stats.daysTracked} hari tracking\n`;
    report += `• ${stats.totalMeals} kali makan tercatat\n\n`;

    report += `📈 *Rata-rata Harian:*\n`;
    report += `🔥 Kalori: ${stats.averages.calories} kkal\n`;
    report += `💪 Protein: ${stats.averages.protein}g\n`;
    report += `🍚 Karbo: ${stats.averages.carbs}g\n`;
    report += `🧈 Lemak: ${stats.averages.fat}g\n\n`;

    const scoreEmoji =
      stats.avgHealthScore >= 7 ? '🟢' : stats.avgHealthScore >= 4 ? '🟡' : '🔴';
    report += `${scoreEmoji} *Health Score:* ${stats.avgHealthScore}/10\n\n`;

    report += `━━━━━━━━━━━━━━━━━\n`;
    report += `💬 *Insight:*\n${insights}`;

    return report;
  }

  /**
   * Save report to sheets
   * @param {string} userId - User ID
   * @param {Object} stats - Report statistics
   * @param {string} insights - Report insights
   * @returns {Promise<void>}
   */
  async saveReport(userId, stats, insights) {
    try {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - 7);

      await sheetsService.saveWeeklyReport({
        userId,
        weekStart: weekStart.toISOString().split('T')[0],
        weekEnd: new Date().toISOString().split('T')[0],
        avgCalories: stats.averages.calories,
        avgProtein: stats.averages.protein,
        avgHealthScore: stats.avgHealthScore,
        topFoods: JSON.stringify(stats.topFoods),
        insights,
        sentAt: new Date().toISOString(),
      });

      logger.info(`Report saved for ${userId}`);
    } catch (error) {
      logger.error('Failed to save report:', error);
    }
  }
}

// Export singleton instance
module.exports = new ReportAgent();

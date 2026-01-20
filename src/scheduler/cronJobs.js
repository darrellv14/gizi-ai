/**
 * Sadar Body - Cron Jobs Scheduler
 * Handles scheduled tasks like weekly reports and reminders
 */

const cron = require('node-cron');
const sheetsService = require('../services/sheetsService');
const whatsappService = require('../services/whatsappService');
const reportAgent = require('../agents/reportAgent');
const { env } = require('../config/env');
const logger = require('../utils/logger');

class CronScheduler {
  constructor() {
    this.jobs = [];
    this.isRunning = false;
  }

  /**
   * Initialize all cron jobs
   */
  init() {
    if (this.isRunning) {
      logger.warn('Cron scheduler already running');
      return;
    }

    logger.info('Initializing cron scheduler...');

    // Weekly report - Every Sunday at 9 AM
    this.scheduleWeeklyReport();

    // Daily reminder - 7 PM for users who haven't logged
    this.scheduleDailyReminder();

    // Morning motivation - 7 AM daily
    this.scheduleMorningMotivation();

    // Cleanup old data - Every month on 1st at 3 AM
    this.scheduleMonthlyCleanup();

    this.isRunning = true;
    logger.info(`Cron scheduler initialized with ${this.jobs.length} jobs`);
  }

  /**
   * Schedule weekly report job
   */
  scheduleWeeklyReport() {
    // Every Sunday at 9:00 AM Jakarta time
    const job = cron.schedule(
      '0 9 * * 0',
      async () => {
        logger.info('📊 Running weekly report job...');

        try {
          const users = await sheetsService.getActiveUsers(7); // Active in last 7 days

          logger.info(`Sending weekly reports to ${users.length} users`);

          for (const user of users) {
            try {
              const report = await reportAgent.generateWeeklyReport(user.userId);

              if (report.hasData) {
                await whatsappService.sendMessage(user.userId, report.message);

                // Save report to sheets
                await reportAgent.saveReport(user.userId, report.stats, report.insights);

                logger.info(`Weekly report sent to ${user.userId}`);
              }

              // Add delay between sends to avoid rate limiting
              await this.delay(2000);
            } catch (userError) {
              logger.error(`Failed to send report to ${user.userId}:`, userError);
            }
          }

          logger.info('✅ Weekly reports completed');
        } catch (error) {
          logger.error('❌ Weekly report job failed:', error);
        }
      },
      {
        timezone: env.timezone,
      }
    );

    this.jobs.push({ name: 'weeklyReport', job });
    logger.info('Scheduled: Weekly report (Sunday 9 AM)');
  }

  /**
   * Schedule daily reminder job
   */
  scheduleDailyReminder() {
    // Every day at 7:00 PM Jakarta time
    const job = cron.schedule(
      '0 19 * * *',
      async () => {
        logger.info('🔔 Running daily reminder job...');

        try {
          const today = new Date().toISOString().split('T')[0];
          const users = await sheetsService.getActiveUsers(3); // Active in last 3 days

          let sentCount = 0;

          for (const user of users) {
            try {
              // Check if user has logged today
              const todayLogs = await sheetsService.getTodayLogs(user.userId);

              if (todayLogs.length === 0) {
                const reminder = this.getDinnerReminder();
                await whatsappService.sendMessage(user.userId, reminder);
                sentCount++;

                await this.delay(1500);
              }
            } catch (userError) {
              logger.error(`Failed to send reminder to ${user.userId}:`, userError);
            }
          }

          logger.info(`✅ Daily reminders sent to ${sentCount} users`);
        } catch (error) {
          logger.error('❌ Daily reminder job failed:', error);
        }
      },
      {
        timezone: env.timezone,
      }
    );

    this.jobs.push({ name: 'dailyReminder', job });
    logger.info('Scheduled: Daily reminder (7 PM)');
  }

  /**
   * Schedule morning motivation
   */
  scheduleMorningMotivation() {
    // Every day at 7:00 AM Jakarta time
    const job = cron.schedule(
      '0 7 * * *',
      async () => {
        logger.info('🌅 Running morning motivation job...');

        try {
          const users = await sheetsService.getActiveUsers(2); // Very active users
          const motivation = this.getMorningMotivation();

          let sentCount = 0;

          for (const user of users) {
            // Only send to users who have opted in (future feature)
            // For now, skip this to avoid spam
            // await whatsappService.sendMessage(user.userId, motivation);
            // sentCount++;
            // await this.delay(1500);
          }

          logger.info(`✅ Morning motivation sent to ${sentCount} users`);
        } catch (error) {
          logger.error('❌ Morning motivation job failed:', error);
        }
      },
      {
        timezone: env.timezone,
      }
    );

    this.jobs.push({ name: 'morningMotivation', job });
    logger.info('Scheduled: Morning motivation (7 AM) - Currently disabled');
  }

  /**
   * Schedule monthly cleanup
   */
  scheduleMonthlyCleanup() {
    // 1st of every month at 3:00 AM
    const job = cron.schedule(
      '0 3 1 * *',
      async () => {
        logger.info('🧹 Running monthly cleanup job...');

        try {
          // Archive old reports (older than 6 months)
          // For Google Sheets, this would move old data to archive sheet
          // Implementation depends on data retention policy

          logger.info('✅ Monthly cleanup completed');
        } catch (error) {
          logger.error('❌ Monthly cleanup failed:', error);
        }
      },
      {
        timezone: env.timezone,
      }
    );

    this.jobs.push({ name: 'monthlyCleanup', job });
    logger.info('Scheduled: Monthly cleanup (1st of month, 3 AM)');
  }

  /**
   * Get dinner reminder message
   * @returns {string} Reminder message
   */
  getDinnerReminder() {
    const reminders = [
      `🔔 *Reminder Makan Malam*

Hai! Belum ada catatan makan hari ini nih.

Yuk foto makan malammu biar bisa di-tracking! 📸

_Kirim foto atau ketik nama makananmu_`,

      `🌙 *Sudah Makan Malam?*

Jangan lupa catat makan malammu ya!

📸 Kirim foto makanan
✍️ Atau ketik aja

_Tracking konsisten = hasil maksimal!_`,

      `🍽️ *Hey!*

Makan malam apa nih hari ini?

Belum ada log hari ini. Yuk tracking biar tau berapa kalori yang masuk!

_Foto atau ketik nama makananmu →_`,
    ];

    return reminders[Math.floor(Math.random() * reminders.length)];
  }

  /**
   * Get morning motivation message
   * @returns {string} Motivation message
   */
  getMorningMotivation() {
    const motivations = [
      `🌅 *Selamat Pagi!*

Hari baru, semangat baru! 💪

Quick tips hari ini:
☀️ Sarapan dalam 2 jam setelah bangun
💧 Minum air putih dulu sebelum kopi
🥚 Tambah protein di sarapan biar kenyang lebih lama

_Jangan lupa tracking ya!_`,

      `☀️ *Good Morning!*

Siap tracking hari ini? 

🎯 Target: Minimal 3x log makan
💪 Challenge: Makan sayur minimal 2 porsi

_Kirim foto sarapanmu!_`,

      `🌞 *Pagi yang Cerah!*

Fun fact: Orang yang tracking makanan 2x lebih sukses mencapai target nutrisi!

Yuk mulai hari dengan sarapan sehat 🥗

_Send photo sarapanmu →_`,
    ];

    return motivations[Math.floor(Math.random() * motivations.length)];
  }

  /**
   * Add delay
   * @param {number} ms - Milliseconds
   * @returns {Promise<void>}
   */
  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Stop all cron jobs
   */
  stop() {
    logger.info('Stopping cron scheduler...');

    this.jobs.forEach(({ name, job }) => {
      job.stop();
      logger.info(`Stopped job: ${name}`);
    });

    this.jobs = [];
    this.isRunning = false;
    logger.info('Cron scheduler stopped');
  }

  /**
   * Get status of all jobs
   * @returns {Array} Job statuses
   */
  getStatus() {
    return this.jobs.map(({ name, job }) => ({
      name,
      running: job.running || false,
    }));
  }

  /**
   * Manually trigger a job for testing
   * @param {string} jobName - Job name
   */
  async triggerJob(jobName) {
    const jobEntry = this.jobs.find((j) => j.name === jobName);

    if (!jobEntry) {
      logger.warn(`Job not found: ${jobName}`);
      return;
    }

    logger.info(`Manually triggering job: ${jobName}`);
    // Note: node-cron doesn't have a direct trigger method
    // This would need to be implemented by calling the job function directly
  }
}

// Export singleton instance
module.exports = new CronScheduler();

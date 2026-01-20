/**
 * Sadar Body - Google Sheets Service
 * Handles all Google Sheets operations for data persistence
 */

const { google } = require('googleapis');
const { env } = require('../config/env');
const { SHEETS } = require('../config/constants');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

class SheetsService {
  constructor() {
    this.sheets = null;
    this.spreadsheetId = env.googleSheetsId;
    this.initialized = false;
  }

  /**
   * Initialize Google Sheets API client
   */
  async init() {
    try {
      const auth = new google.auth.GoogleAuth({
        credentials: {
          client_email: env.googleServiceAccountEmail,
          private_key: env.googlePrivateKey,
        },
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      });

      const client = await auth.getClient();
      this.sheets = google.sheets({ version: 'v4', auth: client });
      this.initialized = true;

      // Verify connection and create sheets if needed
      await this.ensureSheetsExist();

      logger.info('✅ Google Sheets service initialized');
    } catch (error) {
      logger.error('Failed to initialize Google Sheets:', error);
      throw error;
    }
  }

  /**
   * Ensure all required sheets exist with proper headers
   */
  async ensureSheetsExist() {
    const sheetsConfig = {
      [SHEETS.USERS]: [
        'userId',
        'name',
        'joinDate',
        'targetCalories',
        'targetProtein',
        'targetCarbs',
        'targetFat',
        'goal',
        'restrictions',
        'lastActive',
      ],
      [SHEETS.DAILY_LOG]: [
        'id',
        'userId',
        'date',
        'time',
        'mealType',
        'foods',
        'calories',
        'protein',
        'carbs',
        'fat',
        'healthScore',
        'rawData',
      ],
      [SHEETS.WEEKLY_REPORTS]: [
        'id',
        'userId',
        'weekStart',
        'weekEnd',
        'avgCalories',
        'avgProtein',
        'avgCarbs',
        'avgFat',
        'avgHealthScore',
        'totalMeals',
        'topFoods',
        'insights',
        'sentAt',
      ],
    };

    try {
      // Get existing sheets
      const response = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId,
      });

      const existingSheets = response.data.sheets.map(
        (s) => s.properties.title
      );

      // Create missing sheets
      for (const [sheetName, headers] of Object.entries(sheetsConfig)) {
        if (!existingSheets.includes(sheetName)) {
          await this.createSheet(sheetName, headers);
        }
      }
    } catch (error) {
      logger.error('Error ensuring sheets exist:', error);
      // Don't throw - might be permission issue for creating sheets
    }
  }

  /**
   * Create a new sheet with headers
   */
  async createSheet(sheetName, headers) {
    try {
      // Add the sheet
      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        requestBody: {
          requests: [
            {
              addSheet: {
                properties: {
                  title: sheetName,
                },
              },
            },
          ],
        },
      });

      // Add headers
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A1:Z1`,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [headers],
        },
      });

      logger.info(`Created sheet: ${sheetName}`);
    } catch (error) {
      logger.error(`Failed to create sheet ${sheetName}:`, error);
    }
  }

  /**
   * Append a row to a sheet
   * @param {string} sheetName - Name of the sheet
   * @param {Object} data - Data object to append
   * @returns {Promise<boolean>} Success status
   */
  async appendRow(sheetName, data) {
    try {
      const values = [Object.values(data)];

      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:Z`,
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: { values },
      });

      logger.debug(`Appended row to ${sheetName}`);
      return true;
    } catch (error) {
      logger.error(`Failed to append row to ${sheetName}:`, error);
      throw error;
    }
  }

  /**
   * Get all rows from a sheet with optional filtering
   * @param {string} sheetName - Name of the sheet
   * @param {Object} options - Filter options
   * @returns {Promise<Array>} Array of row objects
   */
  async getRows(sheetName, options = {}) {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:Z`,
      });

      const rows = response.data.values || [];
      if (rows.length === 0) return [];

      // Convert to objects
      const headers = rows[0];
      let data = rows.slice(1).map((row) => {
        const obj = {};
        headers.forEach((header, i) => {
          // Parse numbers
          let value = row[i] || '';
          if (['calories', 'protein', 'carbs', 'fat', 'healthScore', 
               'targetCalories', 'targetProtein', 'targetCarbs', 'targetFat',
               'avgCalories', 'avgProtein', 'avgCarbs', 'avgFat', 'avgHealthScore',
               'totalMeals'].includes(header)) {
            value = parseFloat(value) || 0;
          }
          obj[header] = value;
        });
        return obj;
      });

      // Apply filters
      if (options.filter) {
        data = data.filter((row) => {
          return Object.entries(options.filter).every(([key, value]) => {
            // Handle date range filter
            if (typeof value === 'object' && value.dateRange) {
              const rowDate = new Date(row[key]);
              return (
                rowDate >= new Date(value.dateRange.start) &&
                rowDate <= new Date(value.dateRange.end)
              );
            }
            return row[key] === value;
          });
        });
      }

      // Apply sorting
      if (options.sortBy) {
        data.sort((a, b) => {
          if (options.sortOrder === 'desc') {
            return b[options.sortBy] > a[options.sortBy] ? 1 : -1;
          }
          return a[options.sortBy] > b[options.sortBy] ? 1 : -1;
        });
      }

      // Apply limit
      if (options.limit) {
        data = data.slice(0, options.limit);
      }

      return data;
    } catch (error) {
      logger.error(`Failed to get rows from ${sheetName}:`, error);
      throw error;
    }
  }

  /**
   * Update a specific row by finding it first
   * @param {string} sheetName - Name of the sheet
   * @param {Object} filter - Filter to find the row
   * @param {Object} updates - Data to update
   */
  async updateRow(sheetName, filter, updates) {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:Z`,
      });

      const rows = response.data.values || [];
      if (rows.length === 0) return false;

      const headers = rows[0];
      
      // Find the row index
      let rowIndex = -1;
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const matches = Object.entries(filter).every(([key, value]) => {
          const colIndex = headers.indexOf(key);
          return colIndex >= 0 && row[colIndex] === value;
        });
        if (matches) {
          rowIndex = i;
          break;
        }
      }

      if (rowIndex === -1) return false;

      // Merge updates with existing row
      const existingRow = rows[rowIndex];
      const updatedRow = headers.map((header, i) => {
        return updates.hasOwnProperty(header) ? updates[header] : existingRow[i] || '';
      });

      // Update the row
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A${rowIndex + 1}:Z${rowIndex + 1}`,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [updatedRow],
        },
      });

      logger.debug(`Updated row in ${sheetName}`);
      return true;
    } catch (error) {
      logger.error(`Failed to update row in ${sheetName}:`, error);
      throw error;
    }
  }

  /**
   * Get or create a user
   * @param {string} userId - WhatsApp user ID
   * @param {string} name - User name (optional)
   * @returns {Promise<Object>} User object
   */
  async getOrCreateUser(userId, name = 'User') {
    try {
      const users = await this.getRows(SHEETS.USERS, {
        filter: { userId },
      });

      if (users.length > 0) {
        // Update last active
        await this.updateRow(
          SHEETS.USERS,
          { userId },
          { lastActive: new Date().toISOString() }
        );
        return users[0];
      }

      // Create new user with defaults
      const newUser = {
        userId,
        name,
        joinDate: new Date().toISOString().split('T')[0],
        targetCalories: env.defaults.calories,
        targetProtein: env.defaults.protein,
        targetCarbs: env.defaults.carbs,
        targetFat: env.defaults.fat,
        goal: 'maintenance',
        restrictions: '',
        lastActive: new Date().toISOString(),
      };

      await this.appendRow(SHEETS.USERS, newUser);
      logger.info(`Created new user: ${userId}`);
      return newUser;
    } catch (error) {
      logger.error('Failed to get/create user:', error);
      throw error;
    }
  }

  /**
   * Log a meal entry
   * @param {Object} logData - Meal log data
   * @returns {Promise<Object>} Created log entry
   */
  async logMeal(logData) {
    const entry = {
      id: uuidv4(),
      ...logData,
      rawData: JSON.stringify(logData.rawData || {}),
    };

    await this.appendRow(SHEETS.DAILY_LOG, entry);
    return entry;
  }

  /**
   * Get today's logs for a user
   * @param {string} userId - User ID
   * @returns {Promise<Array>} Today's meal logs
   */
  async getTodayLogs(userId) {
    const today = new Date().toISOString().split('T')[0];
    return this.getRows(SHEETS.DAILY_LOG, {
      filter: { userId, date: today },
    });
  }

  /**
   * Get logs for date range
   * @param {string} userId - User ID
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {Promise<Array>} Meal logs in range
   */
  async getLogsInRange(userId, startDate, endDate) {
    const allLogs = await this.getRows(SHEETS.DAILY_LOG, {
      filter: { userId },
    });

    return allLogs.filter((log) => {
      const logDate = new Date(log.date);
      return logDate >= startDate && logDate <= endDate;
    });
  }

  /**
   * Get all active users (active in last 7 days)
   * @returns {Promise<Array>} Active users
   */
  async getActiveUsers() {
    const users = await this.getRows(SHEETS.USERS);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    return users.filter((user) => {
      const lastActive = new Date(user.lastActive);
      return lastActive >= weekAgo;
    });
  }

  /**
   * Save weekly report
   * @param {Object} reportData - Report data
   * @returns {Promise<Object>} Created report
   */
  async saveWeeklyReport(reportData) {
    const report = {
      id: uuidv4(),
      ...reportData,
      sentAt: new Date().toISOString(),
    };

    await this.appendRow(SHEETS.WEEKLY_REPORTS, report);
    return report;
  }

  /**
   * Update user targets
   * @param {string} userId - User ID
   * @param {Object} targets - New targets
   */
  async updateUserTargets(userId, targets) {
    return this.updateRow(SHEETS.USERS, { userId }, targets);
  }
}

// Export singleton instance
module.exports = new SheetsService();

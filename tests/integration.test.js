/**
 * Sadar Body - Integration Tests
 * Tests full conversation flows
 */

// Mock external services
jest.mock('../src/services/geminiService', () => ({
  generateText: jest.fn(),
  analyzeImage: jest.fn(),
  classifyImage: jest.fn(),
}));

jest.mock('../src/services/sheetsService', () => ({
  init: jest.fn(),
  getOrCreateUser: jest.fn(),
  logMeal: jest.fn(),
  getTodayLogs: jest.fn(),
  getLogsInRange: jest.fn(),
  getActiveUsers: jest.fn(),
}));

const geminiService = require('../src/services/geminiService');
const sheetsService = require('../src/services/sheetsService');

describe('Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default mock implementations
    sheetsService.getOrCreateUser.mockResolvedValue({
      userId: '628123456789@c.us',
      name: 'Test User',
      targetCalories: 2000,
      targetProtein: 50,
    });
  });

  describe('Food Analysis Flow', () => {
    it('should analyze food text and return formatted result', async () => {
      const foodAnalysisAgent = require('../src/agents/foodAnalysisAgent');
      
      geminiService.generateText.mockResolvedValue(`{
        "foods": [
          {"name": "Nasi Goreng", "portion": "1 porsi", "calories": 400, "protein": 12, "carbs": 55, "fat": 15}
        ],
        "total": {"calories": 400, "protein": 12, "carbs": 55, "fat": 15},
        "healthScore": 6,
        "notes": "Makanan ini cukup kalori"
      }`);

      const result = await foodAnalysisAgent.analyzeText('nasi goreng');

      expect(result.success).toBe(true);
      expect(result.data.foods).toHaveLength(1);
      expect(result.data.total.calories).toBe(400);
    });

    it('should handle AI error gracefully', async () => {
      const foodAnalysisAgent = require('../src/agents/foodAnalysisAgent');
      
      geminiService.generateText.mockRejectedValue(new Error('API Error'));

      const result = await foodAnalysisAgent.analyzeText('nasi goreng');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('Tracking Flow', () => {
    it('should log meal successfully', async () => {
      const trackingAgent = require('../src/agents/trackingAgent');
      
      sheetsService.logMeal.mockResolvedValue({
        id: 'test-id',
        userId: '628123456789@c.us',
        date: '2025-01-20',
        calories: 400,
      });

      const nutritionData = {
        foods: [{ name: 'Nasi Goreng', calories: 400 }],
        total: { calories: 400, protein: 12, carbs: 55, fat: 15 },
        healthScore: 6,
      };

      const result = await trackingAgent.logMeal('628123456789@c.us', nutritionData);

      expect(result.success).toBe(true);
      expect(result.message).toContain('TERCATAT');
      expect(sheetsService.logMeal).toHaveBeenCalled();
    });

    it('should get today summary', async () => {
      const trackingAgent = require('../src/agents/trackingAgent');
      
      sheetsService.getTodayLogs.mockResolvedValue([
        { foods: 'Nasi Goreng', calories: '400', protein: '12', carbs: '55', fat: '15' },
        { foods: 'Ayam Bakar', calories: '220', protein: '26', carbs: '0', fat: '12' },
      ]);

      const result = await trackingAgent.getTodaySummary('628123456789@c.us');

      expect(result.success).toBe(true);
      expect(result.hasData).toBe(true);
      expect(result.totals.calories).toBe(620);
    });

    it('should handle empty day', async () => {
      const trackingAgent = require('../src/agents/trackingAgent');
      
      sheetsService.getTodayLogs.mockResolvedValue([]);

      const result = await trackingAgent.getTodaySummary('628123456789@c.us');

      expect(result.success).toBe(true);
      expect(result.hasData).toBe(false);
      expect(result.message).toContain('Belum ada');
    });
  });

  describe('Consultation Flow', () => {
    it('should answer nutrition questions', async () => {
      const consultationAgent = require('../src/agents/consultationAgent');
      
      geminiService.generateText.mockResolvedValue(
        '🍜 Mie instan sesekali boleh kok! Tapi kalau tiap hari...'
      );

      const response = await consultationAgent.answer('mie instan tiap hari bahaya ga?');

      expect(response).toContain('Mie instan');
      expect(response).toContain('Ada pertanyaan lain');
    });
  });

  describe('Budget Flow', () => {
    it('should provide budget recommendations', async () => {
      const budgetAgent = require('../src/agents/budgetAgent');
      
      geminiService.generateText.mockResolvedValue(
        '🍱 *MENU HEMAT Rp15.000*\n\n1. Nasi + Telur + Tempe - Rp9.000'
      );

      const response = await budgetAgent.getRecommendation(15000);

      expect(response).toContain('15.000');
      expect(response).toContain('budget');
    });
  });

  describe('Report Flow', () => {
    it('should generate weekly report', async () => {
      const reportAgent = require('../src/agents/reportAgent');
      
      sheetsService.getLogsInRange.mockResolvedValue([
        { date: '2025-01-15', foods: 'Nasi Goreng', calories: '400', protein: '12', healthScore: '6' },
        { date: '2025-01-15', foods: 'Ayam Bakar', calories: '220', protein: '26', healthScore: '7' },
        { date: '2025-01-16', foods: 'Soto Ayam', calories: '250', protein: '15', healthScore: '7' },
      ]);

      geminiService.generateText.mockResolvedValue('💪 Hebat! Konsisten tracking minggu ini.');

      const result = await reportAgent.generateWeeklyReport('628123456789@c.us');

      expect(result.success).toBe(true);
      expect(result.hasData).toBe(true);
      expect(result.stats.totalMeals).toBe(3);
      expect(result.stats.daysTracked).toBe(2);
    });

    it('should handle empty week', async () => {
      const reportAgent = require('../src/agents/reportAgent');
      
      sheetsService.getLogsInRange.mockResolvedValue([]);

      const result = await reportAgent.generateWeeklyReport('628123456789@c.us');

      expect(result.success).toBe(true);
      expect(result.hasData).toBe(false);
    });
  });

  describe('Router Classification', () => {
    it('should route to correct agent', async () => {
      const routerAgent = require('../src/agents/routerAgent');
      const { INTENTS } = require('../src/config/constants');

      // Test food photo classification
      geminiService.classifyImage.mockResolvedValue('food');
      
      const photoResult = await routerAgent.classify({
        type: 'image',
        hasMedia: true,
        mediaBuffer: Buffer.from('test'),
      });
      
      expect(photoResult.intent).toBe(INTENTS.FOOD_PHOTO);

      // Test text classification
      const textResult = routerAgent.classifyText('nasi goreng + telur');
      expect(textResult.intent).toBe(INTENTS.FOOD_TEXT);

      // Test budget classification
      const budgetResult = routerAgent.classifyText('budget 15000');
      expect(budgetResult.intent).toBe(INTENTS.BUDGET_MEAL);
    });
  });
});

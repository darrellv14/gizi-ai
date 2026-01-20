/**
 * Sadar Body - Tracking Agent Tests
 */

const trackingAgent = require('../src/agents/trackingAgent');
const { MEAL_TYPES } = require('../src/config/constants');

describe('TrackingAgent', () => {
  describe('detectMealType', () => {
    // Note: These tests may vary based on current time
    // In production, you'd mock Date
    
    it('should return a valid meal type', () => {
      const mealType = trackingAgent.detectMealType();
      const validTypes = Object.values(MEAL_TYPES);
      
      expect(validTypes).toContain(mealType);
    });
  });

  describe('calculateTotals', () => {
    it('should calculate totals from logs', () => {
      const logs = [
        { calories: '300', protein: '15', carbs: '40', fat: '10' },
        { calories: '500', protein: '25', carbs: '50', fat: '20' },
      ];

      const totals = trackingAgent.calculateTotals(logs);

      expect(totals.calories).toBe(800);
      expect(totals.protein).toBe(40);
      expect(totals.carbs).toBe(90);
      expect(totals.fat).toBe(30);
    });

    it('should handle empty logs', () => {
      const totals = trackingAgent.calculateTotals([]);

      expect(totals.calories).toBe(0);
      expect(totals.protein).toBe(0);
    });

    it('should handle missing values', () => {
      const logs = [
        { calories: '100' },
        { protein: '10' },
      ];

      const totals = trackingAgent.calculateTotals(logs);

      expect(totals.calories).toBe(100);
      expect(totals.protein).toBe(10);
      expect(totals.carbs).toBe(0);
    });

    it('should handle string numbers', () => {
      const logs = [
        { calories: '123.5', protein: '10.5' },
      ];

      const totals = trackingAgent.calculateTotals(logs);

      expect(totals.calories).toBe(123.5);
      expect(totals.protein).toBe(10.5);
    });
  });

  describe('getProgressPercentages', () => {
    it('should calculate correct percentages', () => {
      const totals = { calories: 1000, protein: 40, carbs: 100, fat: 30 };
      const targets = { calories: 2000, protein: 50, carbs: 250, fat: 65 };

      const progress = trackingAgent.getProgressPercentages(totals, targets);

      expect(progress.calories).toBe(50);
      expect(progress.protein).toBe(80);
      expect(progress.carbs).toBe(40);
      expect(progress.fat).toBe(46);
    });

    it('should handle over 100%', () => {
      const totals = { calories: 2500, protein: 60, carbs: 300, fat: 80 };
      const targets = { calories: 2000, protein: 50, carbs: 250, fat: 65 };

      const progress = trackingAgent.getProgressPercentages(totals, targets);

      expect(progress.calories).toBe(125);
      expect(progress.protein).toBe(120);
    });

    it('should round to whole numbers', () => {
      const totals = { calories: 1234, protein: 33, carbs: 150, fat: 45 };
      const targets = { calories: 2000, protein: 50, carbs: 250, fat: 65 };

      const progress = trackingAgent.getProgressPercentages(totals, targets);

      expect(Number.isInteger(progress.calories)).toBe(true);
      expect(Number.isInteger(progress.protein)).toBe(true);
    });
  });
});

/**
 * Sadar Body - Food Analysis Agent Tests
 */

const foodAnalysisAgent = require('../src/agents/foodAnalysisAgent');

describe('FoodAnalysisAgent', () => {
  describe('formatForWhatsApp', () => {
    it('should format successful result correctly', () => {
      const result = {
        success: true,
        data: {
          foods: [
            { name: 'Nasi Putih', portion: '1 centong', calories: 130, protein: 3, carbs: 28, fat: 0 },
            { name: 'Ayam Goreng', portion: '1 potong', calories: 260, protein: 25, carbs: 0, fat: 17 },
          ],
          total: { calories: 390, protein: 28, carbs: 28, fat: 17 },
          healthScore: 7,
          notes: 'Makanan seimbang dengan protein tinggi',
        },
      };

      const formatted = foodAnalysisAgent.formatForWhatsApp(result);

      expect(formatted).toContain('ANALISIS MAKANAN');
      expect(formatted).toContain('Nasi Putih');
      expect(formatted).toContain('Ayam Goreng');
      expect(formatted).toContain('390');
      expect(formatted).toContain('7/10');
    });

    it('should handle failed result', () => {
      const result = {
        success: false,
        error: 'Gagal memproses',
      };

      const formatted = foodAnalysisAgent.formatForWhatsApp(result);

      expect(formatted).toContain('❌');
      expect(formatted).toContain('gagal');
    });
  });

  describe('calculateTotals', () => {
    it('should calculate nutrition totals correctly', () => {
      const foods = [
        { calories: 130, protein: 3, carbs: 28, fat: 0 },
        { calories: 260, protein: 25, carbs: 0, fat: 17 },
        { calories: 150, protein: 10, carbs: 1, fat: 12 },
      ];

      const totals = foodAnalysisAgent.calculateTotals(foods);

      expect(totals.calories).toBe(540);
      expect(totals.protein).toBe(38);
      expect(totals.carbs).toBe(29);
      expect(totals.fat).toBe(29);
    });

    it('should handle empty array', () => {
      const totals = foodAnalysisAgent.calculateTotals([]);

      expect(totals.calories).toBe(0);
      expect(totals.protein).toBe(0);
    });

    it('should handle missing values', () => {
      const foods = [
        { calories: 100 },
        { protein: 10 },
      ];

      const totals = foodAnalysisAgent.calculateTotals(foods);

      expect(totals.calories).toBe(100);
      expect(totals.protein).toBe(10);
    });
  });

  describe('calculateHealthScore', () => {
    it('should give high score for balanced meal', () => {
      const nutrition = {
        calories: 400,
        protein: 25,
        carbs: 45,
        fat: 15,
        fiber: 5,
      };

      const score = foodAnalysisAgent.calculateHealthScore(nutrition);

      expect(score).toBeGreaterThanOrEqual(7);
    });

    it('should penalize high fat', () => {
      const nutrition = {
        calories: 800,
        protein: 10,
        carbs: 50,
        fat: 60,
      };

      const score = foodAnalysisAgent.calculateHealthScore(nutrition);

      expect(score).toBeLessThan(6);
    });

    it('should reward high protein', () => {
      const highProtein = {
        calories: 300,
        protein: 30,
        carbs: 20,
        fat: 10,
      };

      const lowProtein = {
        calories: 300,
        protein: 5,
        carbs: 50,
        fat: 10,
      };

      const highScore = foodAnalysisAgent.calculateHealthScore(highProtein);
      const lowScore = foodAnalysisAgent.calculateHealthScore(lowProtein);

      expect(highScore).toBeGreaterThan(lowScore);
    });
  });
});

D/**
 * Sadar Body - Budget Agent Tests
 */

const budgetAgent = require('../src/agents/budgetAgent');

describe('BudgetAgent', () => {
  describe('parseBudget', () => {
    it('should parse budget with "budget" keyword', () => {
      expect(budgetAgent.constructor.parseBudget('budget 15000')).toBe(15000);
      expect(budgetAgent.constructor.parseBudget('budget 20000')).toBe(20000);
    });

    it('should parse budget with "rp" prefix', () => {
      expect(budgetAgent.constructor.parseBudget('rp 15000')).toBe(15000);
      expect(budgetAgent.constructor.parseBudget('Rp.20000')).toBe(20000);
    });

    it('should parse budget with "ribu" suffix', () => {
      expect(budgetAgent.constructor.parseBudget('15 ribu')).toBe(15000);
      expect(budgetAgent.constructor.parseBudget('20rb')).toBe(20000);
      expect(budgetAgent.constructor.parseBudget('25k')).toBe(25000);
    });

    it('should handle small numbers as thousands', () => {
      expect(budgetAgent.constructor.parseBudget('15')).toBe(15000);
      expect(budgetAgent.constructor.parseBudget('budget 20')).toBe(20000);
    });

    it('should return null for invalid input', () => {
      expect(budgetAgent.constructor.parseBudget('hello')).toBeNull();
      expect(budgetAgent.constructor.parseBudget('')).toBeNull();
    });
  });

  describe('getLowBudgetResponse', () => {
    it('should return helpful message for low budget', () => {
      const response = budgetAgent.getLowBudgetResponse(5000);
      
      expect(response).toContain('5.000');
      expect(response).toContain('SUPER HEMAT');
      expect(response).toContain('Nasi');
      expect(response).toContain('Telur');
    });
  });

  describe('getHighBudgetResponse', () => {
    it('should return suggestions for high budget', () => {
      const response = budgetAgent.getHighBudgetResponse(100000);
      
      expect(response).toContain('100.000');
      expect(response).toContain('PREMIUM');
      expect(response).toContain('meal prep');
    });
  });

  describe('calculateCombinations', () => {
    it('should return valid combinations within budget', () => {
      const combinations = budgetAgent.calculateCombinations(15000);
      
      combinations.forEach(combo => {
        expect(combo.total).toBeLessThanOrEqual(15000);
        expect(combo.items.length).toBeGreaterThan(0);
        expect(combo.calories).toBeGreaterThan(0);
      });
    });

    it('should sort by nutrition value', () => {
      const combinations = budgetAgent.calculateCombinations(20000);
      
      if (combinations.length > 1) {
        const firstValue = combinations[0].calories / combinations[0].total;
        const lastValue = combinations[combinations.length - 1].calories / combinations[combinations.length - 1].total;
        expect(firstValue).toBeGreaterThanOrEqual(lastValue);
      }
    });

    it('should return max 5 combinations', () => {
      const combinations = budgetAgent.calculateCombinations(50000);
      expect(combinations.length).toBeLessThanOrEqual(5);
    });
  });
});

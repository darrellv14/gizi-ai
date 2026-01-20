/**
 * Sadar Body - Parser Utils Tests
 */

const { 
  parseFoodAnalysis, 
  parseFridgeContents, 
  parseLabelAnalysis,
  extractJSON 
} = require('../src/utils/parser');

describe('Parser Utils', () => {
  describe('extractJSON', () => {
    it('should extract JSON from mixed text', () => {
      const text = 'Here is the result: {"name": "test", "value": 123} end of response';
      const result = extractJSON(text);
      
      expect(result).not.toBeNull();
      expect(result.name).toBe('test');
      expect(result.value).toBe(123);
    });

    it('should handle nested JSON', () => {
      const text = '{"outer": {"inner": "value"}}';
      const result = extractJSON(text);
      
      expect(result.outer.inner).toBe('value');
    });

    it('should handle arrays in JSON', () => {
      const text = '{"items": [1, 2, 3]}';
      const result = extractJSON(text);
      
      expect(result.items).toEqual([1, 2, 3]);
    });

    it('should return null for invalid JSON', () => {
      const text = 'no json here';
      const result = extractJSON(text);
      
      expect(result).toBeNull();
    });

    it('should handle JSON with newlines', () => {
      const text = `{
        "name": "test",
        "value": 123
      }`;
      const result = extractJSON(text);
      
      expect(result.name).toBe('test');
    });
  });

  describe('parseFoodAnalysis', () => {
    it('should parse valid food analysis response', () => {
      const response = `{
        "foods": [
          {"name": "Nasi Putih", "portion": "1 centong", "calories": 130, "protein": 3, "carbs": 28, "fat": 0}
        ],
        "total": {"calories": 130, "protein": 3, "carbs": 28, "fat": 0},
        "healthScore": 6,
        "notes": "Test note"
      }`;
      
      const result = parseFoodAnalysis(response);
      
      expect(result.success).toBe(true);
      expect(result.data.foods).toHaveLength(1);
      expect(result.data.total.calories).toBe(130);
    });

    it('should handle invalid response', () => {
      const response = 'This is not valid JSON';
      const result = parseFoodAnalysis(response);
      
      expect(result.success).toBe(false);
    });

    it('should include timestamp', () => {
      const response = '{"foods": [], "total": {}, "healthScore": 5}';
      const result = parseFoodAnalysis(response);
      
      expect(result.timestamp).toBeDefined();
    });
  });

  describe('parseFridgeContents', () => {
    it('should parse valid fridge contents', () => {
      const response = `{
        "ingredients": [
          {"name": "Telur", "category": "protein", "condition": "fresh"},
          {"name": "Bayam", "category": "sayur", "condition": "ok"}
        ],
        "notes": "Kulkas terlihat rapi"
      }`;
      
      const result = parseFridgeContents(response);
      
      expect(result.success).toBe(true);
      expect(result.data.ingredients).toHaveLength(2);
    });

    it('should handle empty ingredients', () => {
      const response = '{"ingredients": [], "notes": "Kulkas kosong"}';
      const result = parseFridgeContents(response);
      
      expect(result.success).toBe(true);
      expect(result.data.ingredients).toHaveLength(0);
    });
  });

  describe('parseLabelAnalysis', () => {
    it('should parse valid label analysis', () => {
      const response = `{
        "productName": "Mie Goreng",
        "servingSize": "85g",
        "nutritionPer100g": {
          "calories": 450,
          "protein": 8,
          "carbs": 60,
          "fat": 20,
          "sodium": 1000
        },
        "warnings": [
          {"type": "high_sodium", "message": "Sodium sangat tinggi"}
        ],
        "healthScore": 3,
        "verdict": "Konsumsi secukupnya"
      }`;
      
      const result = parseLabelAnalysis(response);
      
      expect(result.success).toBe(true);
      expect(result.data.productName).toBe('Mie Goreng');
      expect(result.data.warnings).toHaveLength(1);
    });
  });
});

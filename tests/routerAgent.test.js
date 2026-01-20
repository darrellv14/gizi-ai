/**
 * Sadar Body - Router Agent Tests
 */

const routerAgent = require('../src/agents/routerAgent');
const { INTENTS } = require('../src/config/constants');

describe('RouterAgent', () => {
  describe('classifyText', () => {
    it('should classify food text correctly', () => {
      const result = routerAgent.classifyText('nasi goreng + telur');
      expect(result.intent).toBe(INTENTS.FOOD_TEXT);
    });

    it('should classify view today intent', () => {
      const result = routerAgent.classifyText('hari ini');
      expect(result.intent).toBe(INTENTS.VIEW_TODAY);
    });

    it('should classify view weekly intent', () => {
      const result = routerAgent.classifyText('minggu ini');
      expect(result.intent).toBe(INTENTS.VIEW_WEEKLY);
    });

    it('should classify budget intent', () => {
      const result = routerAgent.classifyText('budget 15000');
      expect(result.intent).toBe(INTENTS.BUDGET_MEAL);
    });

    it('should classify help intent', () => {
      const result = routerAgent.classifyText('help');
      expect(result.intent).toBe(INTENTS.HELP);
    });

    it('should classify track meal intent', () => {
      const result = routerAgent.classifyText('catat');
      expect(result.intent).toBe(INTENTS.TRACK_MEAL);
    });

    it('should default to consultation for questions', () => {
      const result = routerAgent.classifyText('apakah makan malam sebelum tidur berbahaya?');
      expect(result.intent).toBe(INTENTS.CONSULTATION);
    });
  });

  describe('looksLikeFood', () => {
    it('should detect Indonesian food names', () => {
      expect(routerAgent.looksLikeFood('nasi goreng')).toBe(true);
      expect(routerAgent.looksLikeFood('ayam bakar')).toBe(true);
      expect(routerAgent.looksLikeFood('tempe goreng')).toBe(true);
      expect(routerAgent.looksLikeFood('soto ayam')).toBe(true);
      expect(routerAgent.looksLikeFood('rendang')).toBe(true);
    });

    it('should detect food patterns', () => {
      expect(routerAgent.looksLikeFood('2 porsi')).toBe(true);
      expect(routerAgent.looksLikeFood('1 piring')).toBe(true);
      expect(routerAgent.looksLikeFood('makan siang')).toBe(true);
    });

    it('should not match non-food text', () => {
      expect(routerAgent.looksLikeFood('hello')).toBe(false);
      expect(routerAgent.looksLikeFood('how are you')).toBe(false);
    });
  });

  describe('isQuestion', () => {
    it('should detect questions', () => {
      expect(routerAgent.isQuestion('apa bedanya protein hewani dan nabati?')).toBe(true);
      expect(routerAgent.isQuestion('apakah mie instan sehat?')).toBe(true);
      expect(routerAgent.isQuestion('bagaimana cara diet?')).toBe(true);
      expect(routerAgent.isQuestion('boleh makan telur tiap hari?')).toBe(true);
    });

    it('should not detect non-questions', () => {
      expect(routerAgent.isQuestion('nasi goreng')).toBe(false);
      expect(routerAgent.isQuestion('catat')).toBe(false);
    });
  });

  describe('isConfirmation', () => {
    it('should detect confirmation words', () => {
      expect(routerAgent.isConfirmation('ya')).toBe(true);
      expect(routerAgent.isConfirmation('iya')).toBe(true);
      expect(routerAgent.isConfirmation('ok')).toBe(true);
      expect(routerAgent.isConfirmation('catat')).toBe(true);
      expect(routerAgent.isConfirmation('simpan')).toBe(true);
    });

    it('should not match non-confirmations', () => {
      expect(routerAgent.isConfirmation('tidak')).toBe(false);
      expect(routerAgent.isConfirmation('batal')).toBe(false);
    });
  });

  describe('isRejection', () => {
    it('should detect rejection words', () => {
      expect(routerAgent.isRejection('tidak')).toBe(true);
      expect(routerAgent.isRejection('nggak')).toBe(true);
      expect(routerAgent.isRejection('batal')).toBe(true);
      expect(routerAgent.isRejection('cancel')).toBe(true);
    });

    it('should not match non-rejections', () => {
      expect(routerAgent.isRejection('ya')).toBe(false);
      expect(routerAgent.isRejection('ok')).toBe(false);
    });
  });
});

/**
 * Jest Test Setup
 * Runs before each test file
 */

// Mock environment variables for testing
process.env.NODE_ENV = 'test';
process.env.GEMINI_API_KEY = 'test-api-key';
process.env.GOOGLE_SHEETS_ID = 'test-sheet-id';
process.env.TIMEZONE = 'Asia/Jakarta';

// Increase timeout for async operations
jest.setTimeout(10000);

// Global test utilities
global.mockDate = (dateString) => {
  const RealDate = Date;
  global.Date = class extends RealDate {
    constructor(...args) {
      if (args.length === 0) {
        return new RealDate(dateString);
      }
      return new RealDate(...args);
    }
    static now() {
      return new RealDate(dateString).getTime();
    }
  };
};

global.restoreDate = () => {
  global.Date = Date;
};

// Suppress console logs during tests (optional)
// global.console = {
//   ...console,
//   log: jest.fn(),
//   info: jest.fn(),
//   debug: jest.fn(),
// };

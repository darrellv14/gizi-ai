/**
 * Sadar Body - Logger Utility
 * Winston-based logging with file and console transports
 */

const winston = require('winston');
const path = require('path');
const { env } = require('../config/env');

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
    let logMsg = `${timestamp} [${level.toUpperCase()}]: ${stack || message}`;
    if (Object.keys(meta).length > 0) {
      logMsg += ` ${JSON.stringify(meta)}`;
    }
    return logMsg;
  })
);

// Define console format with colors
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ level, message, timestamp, ...meta }) => {
    let logMsg = `${timestamp} ${level}: ${message}`;
    if (Object.keys(meta).length > 0) {
      logMsg += `\n${JSON.stringify(meta, null, 2)}`;
    }
    return logMsg;
  })
);

// Create logger instance
const logger = winston.createLogger({
  level: env.logLevel || 'info',
  format: logFormat,
  transports: [
    // Console transport
    new winston.transports.Console({
      format: consoleFormat,
    }),
  ],
});

// Add file transports in production
if (env.isProd) {
  const logsDir = path.join(process.cwd(), 'logs');
  
  logger.add(
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );

  logger.add(
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880,
      maxFiles: 5,
    })
  );
}

module.exports = logger;

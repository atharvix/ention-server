const pino = require('pino');
const config = require('./index');
const path = require('path');
const fs = require('fs');

// Ensure logs directory exists
const logDir = path.dirname(config.logging.file);
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const targets = [];

// Console output
if (config.app.env === 'development') {
  targets.push({
    target: 'pino-pretty',
    level: config.logging.level,
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
    },
  });
} else {
  targets.push({
    target: 'pino/file',
    level: config.logging.level,
    options: { destination: 1 }, // stdout
  });
}

// File output
targets.push({
  target: 'pino/file',
  level: config.logging.level,
  options: { destination: config.logging.file },
});

const logger = pino({
  level: config.logging.level,
  transport: { targets },
  base: { service: config.app.name, env: config.app.env },
  timestamp: pino.stdTimeFunctions.isoTime,
});

module.exports = logger;

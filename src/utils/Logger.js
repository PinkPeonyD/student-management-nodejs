const fs = require('fs');
const path = require('path');
const util = require('util');
const winston = require('winston');

class Logger {
  #isVerboseModeEnabled = false;
  #isQuietModeEnabled = false;
  #logger;

  constructor(verbose = false, quiet = false, options = {}) {
    const env = options.env || process.env.NODE_ENV || 'development';
    const logDir = options.logDir || path.join(__dirname, '..', '..', 'logs');
    const level =
      options.level ||
      process.env.LOG_LEVEL ||
      (verbose ? 'debug' : env === 'production' ? 'debug' : 'info');

    this.#isVerboseModeEnabled = verbose;
    this.#isQuietModeEnabled = quiet;

    const baseFormat = winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.splat(),
      winston.format.json()
    );

    const transports = [];
    if (env === 'production') {
      fs.mkdirSync(logDir, { recursive: true });
      transports.push(
        new winston.transports.File({
          filename: path.join(logDir, 'error.log'),
          level: 'error',
        })
      );
      transports.push(
        new winston.transports.File({
          filename: path.join(logDir, 'combined.log'),
        })
      );
    } else {
      transports.push(
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.timestamp(),
            winston.format.printf(
              ({ timestamp, level, message }) =>
                `${timestamp} ${level}: ${message}`
            )
          ),
        })
      );
    }

    this.#logger = winston.createLogger({
      level,
      format: baseFormat,
      transports,
    });
  }

  #formatMessage(args) {
    return util.format(...args);
  }

  log(...data) {
    if (this.#isQuietModeEnabled) return;
    if (this.#isVerboseModeEnabled) {
      this.debug(...data);
      return;
    }
    this.info(...data);
  }

  info(...data) {
    if (this.#isQuietModeEnabled) return;
    this.#logger.info(this.#formatMessage(data));
  }

  warn(...data) {
    if (this.#isQuietModeEnabled) return;
    this.#logger.warn(this.#formatMessage(data));
  }

  error(...data) {
    if (this.#isQuietModeEnabled) return;
    this.#logger.error(this.#formatMessage(data));
  }

  debug(...data) {
    if (this.#isQuietModeEnabled) return;
    this.#logger.debug(this.#formatMessage(data));
  }

  fatal(...data) {
    this.error('FATAL:', ...data);
  }
}

module.exports = Logger;

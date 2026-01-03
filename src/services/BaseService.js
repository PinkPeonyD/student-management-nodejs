const db = require('../db');

class BaseService {
  constructor(options = {}) {
    const { logger = console, dbClient = db } = options;
    this.logger = logger;
    this.db = dbClient;
  }
}

module.exports = BaseService;

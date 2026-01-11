const db = require('../db');

class BaseService {
  constructor(options = {}) {
    const { dbClient = db } = options;
    this.db = dbClient;
  }
}

module.exports = BaseService;

const BaseService = require('./BaseService');

class SubjectsService {
  constructor(options = {}) {
    const { dbClient, logger } = options;
    this.db = dbClient || new BaseService({ dbClient }).db;
    this.logger = logger || console;
  }

  mapSubject(row) {
    if (!row) return null;
    return {
      id: row.id,
      subjectName: row.subject_name,
      createdAt: row.created_at,
    };
  }

  async getAll() {
    if (this.logger?.debug) {
      this.logger.debug('Fetching subjects list');
    }
    const { rows } = await this.db.query(
      'select id, subject_name, created_at from subjects order by subject_name asc'
    );
    return rows.map((row) => this.mapSubject(row));
  }

  async createSubject(subjectName) {
    const { rows } = await this.db.query(
      `insert into subjects (subject_name)
       values ($1)
       returning id, subject_name, created_at`,
      [subjectName]
    );
    const subject = this.mapSubject(rows[0]);
    if (this.logger?.info) {
      this.logger.info(`Subject created: ${subjectName}`);
    }
    return subject;
  }

  async getById(id) {
    if (this.logger?.debug) {
      this.logger.debug(`Fetching subject by id: ${id}`);
    }
    const { rows } = await this.db.query(
      'select id, subject_name, created_at from subjects where id = $1',
      [Number(id)]
    );
    return this.mapSubject(rows[0]);
  }

  async removeSubject(id) {
    const { rows } = await this.db.query(
      `delete from subjects where id = $1
       returning id, subject_name, created_at`,
      [Number(id)]
    );
    const removed = this.mapSubject(rows[0]);
    if (!removed) {
      if (this.logger?.warn) {
        this.logger.warn(`Subject not found for removal: ${id}`);
      }
      return null;
    }
    if (this.logger?.info) {
      this.logger.info(`Subject removed: ${removed.id}`);
    }
    return removed;
  }
}

module.exports = SubjectsService;

const BaseService = require('./BaseService');

class SubjectsService {
  constructor(options = {}) {
    const { logger = console, dbClient } = options;
    this.logger = logger;
    this.db = dbClient || new BaseService(options).db;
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
    return this.mapSubject(rows[0]);
  }

  async getById(id) {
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
    return this.mapSubject(rows[0]);
  }
}

module.exports = SubjectsService;

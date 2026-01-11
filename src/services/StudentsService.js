const EventEmitter = require('events');
const BaseService = require('./BaseService');

class StudentsService extends EventEmitter {
  constructor(options = {}) {
    super();
    const { dbClient } = options;
    this.db = dbClient || new BaseService({ dbClient }).db;
  }

  columns() {
    return 'id, name, age, group_name, user_id, created_at, updated_at';
  }

  mapRow(row) {
    if (!row) return null;
    return {
      id: String(row.id),
      name: row.name,
      age: row.age,
      group: row.group_name,
      userId: row.user_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async addStudent(name, age, group, userId = null) {
    try {
      if (userId === null || userId === undefined) {
        const error = new Error('userId is required to create a student');
        error.status = 400;
        throw error;
      }
      const { rows } = await this.db.query(
        `insert into students (name, age, group_name, user_id)
         values ($1, $2, $3, $4)
         returning id, name, age, group_name, user_id, created_at, updated_at`,
        [name, age, group, userId]
      );
      const student = this.mapRow(rows[0]);
      this.emit('student:added', student);
      return student;
    } catch (error) {
      this.emit('student:error', error);
      if (error.status) {
        throw error;
      }
      throw new Error(`Failed to add student: ${error.message}`);
    }
  }

  async removeStudent(id) {
    const numericId = Number(id);
    const { rows } = await this.db.query(
      `delete from students where id = $1
         returning id, name, age, group_name, user_id, created_at, updated_at`,
      [numericId]
    );
    if (!rows[0]) {
      const notFoundError = new Error(`Student with id ${id} not found`);
      notFoundError.status = 404;
      this.emit('student:error', notFoundError);
      throw notFoundError;
    }
    const removed = this.mapRow(rows[0]);
    this.emit('student:removed', removed);
    return removed;
  }

  async updateStudent(id, updates = {}) {
    const allowed = ['name', 'age', 'group', 'userId'];
    const payload = Object.fromEntries(
      Object.entries(updates).filter(
        ([key, value]) => allowed.includes(key) && value !== undefined
      )
    );

    if (Object.keys(payload).length === 0) {
      const error = new Error('No valid fields provided for update');
      error.status = 400;
      throw error;
    }

    const sets = [];
    const values = [];
    let idx = 1;

    if (payload.name !== undefined) {
      sets.push(`name = $${idx++}`);
      values.push(payload.name);
    }
    if (payload.age !== undefined) {
      sets.push(`age = $${idx++}`);
      values.push(payload.age);
    }
    if (payload.group !== undefined) {
      sets.push(`group_name = $${idx++}`);
      values.push(payload.group);
    }
    if (payload.userId !== undefined) {
      sets.push(`user_id = $${idx++}`);
      values.push(payload.userId);
    }

    sets.push('updated_at = now()');
    values.push(Number(id));

    const { rows } = await this.db.query(
      `update students set ${sets.join(', ')} where id = $${idx}
         returning id, name, age, group_name, user_id, created_at, updated_at`,
      values
    );
    if (!rows[0]) {
      const notFoundError = new Error(`Student with id ${id} not found`);
      notFoundError.status = 404;
      this.emit('student:error', notFoundError);
      throw notFoundError;
    }
    const updated = this.mapRow(rows[0]);
    this.emit('student:updated', updated);
    return updated;
  }

  async replaceAll(studentsArray = []) {
    if (!Array.isArray(studentsArray)) {
      throw new Error('New students collection must be an array');
    }
    const missingUserId = studentsArray.find(
      (student) => student.userId === null || student.userId === undefined
    );
    if (missingUserId) {
      const error = new Error('userId is required for every student');
      error.status = 400;
      throw error;
    }

    const client = await this.db.connect();
    try {
      await client.query('BEGIN');
      await client.query('TRUNCATE students RESTART IDENTITY CASCADE');

      const inserted = [];
      for (const s of studentsArray) {
        const { rows } = await client.query(
          `insert into students (name, age, group_name, user_id)
           values ($1, $2, $3, $4)
           returning id, name, age, group_name, user_id, created_at, updated_at`,
          [s.name, s.age, s.group, s.userId || null]
        );
        inserted.push(this.mapRow(rows[0]));
      }

      await client.query('COMMIT');
      this.emit('student:replaced', inserted);
      return inserted;
    } catch (error) {
      await client.query('ROLLBACK');
      this.emit('student:error', error);
      throw new Error(`Failed to replace students: ${error.message}`);
    } finally {
      client.release();
    }
  }

  async getStudentById(id) {
    const numericId = Number(id);
    const { rows } = await this.db.query(
      `select ${this.columns()} from students where id = $1`,
      [numericId]
    );
    const student = this.mapRow(rows[0]);
    this.emit('student:retrieved', { id, student });
    return student;
  }

  async getStudentsByGroup(group) {
    const { rows } = await this.db.query(
      `select ${this.columns()} from students where group_name = $1 order by id`,
      [group]
    );
    const students = rows.map((row) => this.mapRow(row));
    this.emit('student:group', { group, students });
    return students;
  }

  async getAllStudents() {
    const { rows } = await this.db.query(
      `select ${this.columns()} from students order by id`
    );
    const snapshot = rows.map((row) => this.mapRow(row));
    this.emit('student:list', snapshot);
    return snapshot;
  }

  async calculateAverageAge() {
    const { rows } = await this.db.query(
      'select avg(age)::float as average from students'
    );
    const average = Number(rows[0]?.average ?? 0);
    this.emit('student:average', average || 0);
    return average || 0;
  }

  async findByUserId(userId) {
    const { rows } = await this.db.query(
      `select ${this.columns()}
       from students
       where user_id = $1`,
      [userId]
    );
    return this.mapRow(rows[0]);
  }
}

module.exports = StudentsService;

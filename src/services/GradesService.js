const BaseService = require('./BaseService');

class GradesService {
  constructor(options = {}) {
    const { dbClient, logger } = options;
    this.db = dbClient || new BaseService({ dbClient }).db;
    this.logger = logger || console;
  }

  baseSelect() {
    return `
      select g.id,
             g.student_id,
             st.name as student_name,
             g.subject_id,
             sub.subject_name,
             g.grade,
             g.evaluated_at,
             g.teacher_id,
             concat(u.name, ' ', u.surname) as teacher_name
      from grades g
      join students st on st.id = g.student_id
      join subjects sub on sub.id = g.subject_id
      left join users u on u.id = g.teacher_id
    `;
  }

  mapGrade(row) {
    if (!row) return null;
    return {
      id: row.id,
      studentId: row.student_id,
      studentName: row.student_name,
      subjectId: row.subject_id,
      subjectName: row.subject_name,
      grade: row.grade,
      evaluatedAt: row.evaluated_at,
      teacherId: row.teacher_id,
      teacherName: row.teacher_name,
    };
  }

  async addGrade({ studentId, subjectId, grade, teacherId, evaluatedAt }) {
    const { rows } = await this.db.query(
      `insert into grades (student_id, subject_id, grade, teacher_id, evaluated_at)
       values ($1, $2, $3, $4, coalesce($5, now()))
       returning id, student_id, subject_id, grade, evaluated_at, teacher_id`,
      [studentId, subjectId, grade, teacherId || null, evaluatedAt || null]
    );

    const created = rows[0];
    const result = await this.getGradeById(created.id);
    if (this.logger?.info) {
      this.logger.info(
        `Grade created: student ${studentId}, subject ${subjectId}, grade ${grade}`
      );
    }
    return result;
  }

  async getGradeById(id) {
    if (this.logger?.debug) {
      this.logger.debug(`Fetching grade by id: ${id}`);
    }
    const { rows } = await this.db.query(
      `${this.baseSelect()} where g.id = $1`,
      [id]
    );
    return this.mapGrade(rows[0]);
  }

  async getGradesByStudentId(studentId) {
    if (this.logger?.debug) {
      this.logger.debug(`Fetching grades for student: ${studentId}`);
    }
    const { rows } = await this.db.query(
      `${this.baseSelect()}
       where g.student_id = $1
       order by g.evaluated_at desc, g.id desc`,
      [Number(studentId)]
    );
    return rows.map((row) => this.mapGrade(row));
  }
}

module.exports = GradesService;

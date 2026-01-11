const GradesService = require('../../src/services/GradesService');

const createLogger = () => ({
  log: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
});

describe('GradesService', () => {
  it('creates a grade and returns mapped data', async () => {
    const db = { query: jest.fn() };
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 10 }] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 10,
            student_id: 1,
            student_name: 'Alice',
            subject_id: 2,
            subject_name: 'Math',
            grade: 90,
            evaluated_at: new Date('2024-02-02T12:00:00Z'),
            teacher_id: 'teacher-1',
            teacher_name: 'John Doe',
          },
        ],
      });

    const service = new GradesService({ dbClient: db, logger: createLogger() });

    const result = await service.addGrade({
      studentId: 1,
      subjectId: 2,
      grade: 90,
      teacherId: 'teacher-1',
    });

    expect(result).toMatchObject({
      id: 10,
      studentId: 1,
      subjectId: 2,
      grade: 90,
      teacherId: 'teacher-1',
      teacherName: 'John Doe',
    });
  });

  it('lists grades for a student', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 11,
            student_id: 5,
            student_name: 'Bob',
            subject_id: 3,
            subject_name: 'History',
            grade: 75,
            evaluated_at: new Date('2024-02-03T12:00:00Z'),
            teacher_id: null,
            teacher_name: null,
          },
        ],
      }),
    };
    const service = new GradesService({ dbClient: db, logger: createLogger() });

    const result = await service.getGradesByStudentId(5);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 11,
      studentId: 5,
      subjectId: 3,
      grade: 75,
    });
  });

  it('returns a grade by id', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 15,
            student_id: 4,
            student_name: 'Mia',
            subject_id: 7,
            subject_name: 'Biology',
            grade: 88,
            evaluated_at: new Date('2024-02-04T12:00:00Z'),
            teacher_id: 'teacher-9',
            teacher_name: 'Jane Doe',
          },
        ],
      }),
    };
    const service = new GradesService({ dbClient: db, logger: createLogger() });

    const result = await service.getGradeById(15);

    expect(result).toMatchObject({
      id: 15,
      studentId: 4,
      subjectId: 7,
      grade: 88,
      teacherId: 'teacher-9',
    });
  });
});

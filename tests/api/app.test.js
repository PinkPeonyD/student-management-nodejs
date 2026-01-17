const request = require('supertest');
const jwt = require('jsonwebtoken');
const createApp = require('../../src/app');

const createToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET || 'test-secret');

const tokens = {
  admin: createToken({ sub: 'admin-1', role: 'admin' }),
  moderator: createToken({ sub: 'moderator-1', role: 'moderator' }),
  teacher: createToken({ sub: 'teacher-1', role: 'teacher' }),
  student: createToken({
    sub: 'student-1',
    role: 'student',
    studentId: '1',
  }),
  otherStudent: createToken({
    sub: 'student-2',
    role: 'student',
    studentId: '2',
  }),
};

const buildApp = ({
  enableSwagger = false,
  enableStatusMonitor = false,
} = {}) => {
  const services = {
    authService: {
      login: jest.fn(),
      registerStudent: jest.fn(),
    },
    studentsService: {
      getAllStudents: jest.fn(),
      getStudentById: jest.fn(),
      getStudentsByGroup: jest.fn(),
      calculateAverageAge: jest.fn(),
      addStudent: jest.fn(),
      updateStudent: jest.fn(),
      removeStudent: jest.fn(),
      replaceAll: jest.fn(),
    },
    subjectsService: {
      getAll: jest.fn(),
      createSubject: jest.fn(),
      removeSubject: jest.fn(),
      getById: jest.fn(),
    },
    gradesService: {
      getGradesByStudentId: jest.fn(),
      addGrade: jest.fn(),
    },
  };

  const backupManager = {
    intervalId: null,
    intervalMs: 5000,
    start: jest.fn().mockResolvedValue(),
    stop: jest.fn(),
  };

  const logger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    log: jest.fn(),
  };

  const app = createApp({
    logger,
    services,
    backupManager,
    enableSwagger,
    enableStatusMonitor,
  });

  return { app, services, backupManager };
};

describe('API server', () => {
  it('returns health status', async () => {
    const { app } = buildApp();

    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      message: 'Student Management API',
    });
  });

  it('serves status monitor page', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { app } = buildApp({ enableStatusMonitor: true });

    const res = await request(app)
      .get('/status')
      .set('Authorization', `Bearer ${tokens.admin}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    warnSpy.mockRestore();
  });

  it('restricts status monitor to admins and moderators', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { app } = buildApp({ enableStatusMonitor: true });

    const unauthorizedRes = await request(app).get('/status');
    const forbiddenRes = await request(app)
      .get('/status')
      .set('Authorization', `Bearer ${tokens.teacher}`);
    const moderatorRes = await request(app)
      .get('/status')
      .set('Authorization', `Bearer ${tokens.moderator}`);

    expect(unauthorizedRes.status).toBe(401);
    expect(forbiddenRes.status).toBe(403);
    expect(moderatorRes.status).toBe(200);
    warnSpy.mockRestore();
  });

  it('serves swagger UI page', async () => {
    const { app } = buildApp({ enableSwagger: true });

    const res = await request(app).get('/api-docs/');

    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger-ui');
  });

  it('handles login', async () => {
    const { app, services } = buildApp();
    services.authService.login.mockResolvedValue({
      token: 'token-1',
      user: {
        id: 'user-1',
        name: 'Ann',
        surname: 'Lee',
        email: 'ann@example.com',
        role: 'student',
        studentId: 'student-1',
      },
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ann@example.com', password: 'secret' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBe('token-1');
    expect(services.authService.login).toHaveBeenCalledWith(
      'ann@example.com',
      'secret'
    );
  });

  it('rejects login with invalid payload', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ann@example.com' });

    expect(res.status).toBe(400);
  });

  it('handles registration', async () => {
    const { app, services } = buildApp();
    services.authService.registerStudent.mockResolvedValue({
      token: 'token-2',
      user: {
        id: 'user-2',
        name: 'Mia',
        surname: 'Stone',
        email: 'mia@example.com',
        role: 'student',
        studentId: 'student-2',
      },
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Mia',
      surname: 'Stone',
      email: 'mia@example.com',
      password: 'secret123',
      age: 19,
      group: '2',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBe('token-2');
    expect(services.authService.registerStudent).toHaveBeenCalledWith({
      name: 'Mia',
      surname: 'Stone',
      email: 'mia@example.com',
      password: 'secret123',
      age: 19,
      group: '2',
    });
  });

  it('rejects registration with invalid payload', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'bad' });

    expect(res.status).toBe(400);
  });

  it('allows teachers to list students', async () => {
    const { app, services } = buildApp();
    services.studentsService.getAllStudents.mockResolvedValue([
      {
        id: '1',
        name: 'Alice',
        age: 20,
        group: '3',
        userId: 'user-1',
      },
    ]);

    const res = await request(app)
      .get('/api/students')
      .set('Authorization', `Bearer ${tokens.teacher}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('rejects students from listing all students', async () => {
    const { app } = buildApp();
    const res = await request(app)
      .get('/api/students')
      .set('Authorization', `Bearer ${tokens.student}`);

    expect(res.status).toBe(403);
  });

  it('allows students to access their own profile', async () => {
    const { app, services } = buildApp();
    services.studentsService.getStudentById.mockResolvedValue({
      id: '1',
      name: 'Alice',
      age: 20,
      group: '3',
      userId: 'user-1',
    });

    const res = await request(app)
      .get('/api/students/1')
      .set('Authorization', `Bearer ${tokens.student}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe('1');
  });

  it('returns 404 when student profile is missing', async () => {
    const { app, services } = buildApp();
    services.studentsService.getStudentById.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/students/404')
      .set('Authorization', `Bearer ${tokens.teacher}`);

    expect(res.status).toBe(404);
  });

  it('creates a student for admin', async () => {
    const { app, services } = buildApp();
    services.studentsService.addStudent.mockResolvedValue({
      id: '3',
      name: 'Tom',
      age: 23,
      group: '4',
      userId: '8ae954b4-58a7-4fdd-839f-7b320d5d8988',
    });

    const res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({
        name: 'Tom',
        age: 23,
        group: '4',
        userId: '8ae954b4-58a7-4fdd-839f-7b320d5d8988',
      });

    expect(res.status).toBe(201);
    expect(res.body.id).toBe('3');
    expect(services.studentsService.addStudent).toHaveBeenCalledWith(
      'Tom',
      23,
      '4',
      '8ae954b4-58a7-4fdd-839f-7b320d5d8988'
    );
  });

  it('updates a student for admin', async () => {
    const { app, services } = buildApp();
    services.studentsService.updateStudent.mockResolvedValue({
      id: '3',
      name: 'Tommy',
      age: 24,
      group: '4',
      userId: '8ae954b4-58a7-4fdd-839f-7b320d5d8988',
    });

    const res = await request(app)
      .put('/api/students/3')
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({ name: 'Tommy', age: 24 });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Tommy');
    expect(services.studentsService.updateStudent).toHaveBeenCalledWith(3, {
      name: 'Tommy',
      age: 24,
    });
  });

  it('deletes a student for admin', async () => {
    const { app, services } = buildApp();
    services.studentsService.removeStudent.mockResolvedValue({
      id: '3',
    });

    const res = await request(app)
      .delete('/api/students/3')
      .set('Authorization', `Bearer ${tokens.admin}`);

    expect(res.status).toBe(204);
    expect(services.studentsService.removeStudent).toHaveBeenCalledWith(3);
  });

  it('replaces all students for admin', async () => {
    const { app, services } = buildApp();
    services.studentsService.replaceAll.mockResolvedValue([
      { id: '1', name: 'Alice' },
      { id: '2', name: 'Bob' },
    ]);

    const res = await request(app)
      .put('/api/students')
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send([
        {
          name: 'Alice',
          age: 20,
          group: '1',
          userId: 'c2f5a12e-9b0e-4a2f-bd57-5c8c2a5f0f12',
        },
        {
          name: 'Bob',
          age: 21,
          group: '2',
          userId: 'a5f8d7b1-4c2e-4c8c-9cf9-9b989bf4d5a0',
        },
      ]);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(services.studentsService.replaceAll).toHaveBeenCalled();
  });

  it('returns backup status for admin', async () => {
    const { app } = buildApp();
    const res = await request(app)
      .get('/api/backup/status')
      .set('Authorization', `Bearer ${tokens.admin}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('stopped');
  });

  it('returns 401 for protected routes without token', async () => {
    const { app } = buildApp();

    const res = await request(app).get('/api/students');

    expect(res.status).toBe(401);
  });

  it('returns 401 for invalid token', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .get('/api/students')
      .set('Authorization', 'Bearer invalid.token');

    expect(res.status).toBe(401);
  });

  it('returns 404 for unknown routes', async () => {
    const { app } = buildApp();

    const res = await request(app).get('/api/unknown');

    expect(res.status).toBe(404);
  });

  it('lists subjects for authenticated users', async () => {
    const { app, services } = buildApp();
    services.subjectsService.getAll.mockResolvedValue([
      { id: 1, subjectName: 'Math' },
    ]);

    const res = await request(app)
      .get('/api/subjects')
      .set('Authorization', `Bearer ${tokens.student}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('rejects subject creation for non-admin', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .post('/api/subjects')
      .set('Authorization', `Bearer ${tokens.teacher}`)
      .send({ subject_name: 'Biology' });

    expect(res.status).toBe(403);
  });

  it('validates subject creation payload', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .post('/api/subjects')
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it('creates a subject for admin', async () => {
    const { app, services } = buildApp();
    services.subjectsService.createSubject.mockResolvedValue({
      id: 2,
      subjectName: 'Physics',
    });

    const res = await request(app)
      .post('/api/subjects')
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({ subject_name: 'Physics' });

    expect(res.status).toBe(201);
    expect(res.body.subjectName).toBe('Physics');
  });

  it('returns 404 when deleting missing subject', async () => {
    const { app, services } = buildApp();
    services.subjectsService.removeSubject.mockResolvedValue(null);

    const res = await request(app)
      .delete('/api/subjects/999')
      .set('Authorization', `Bearer ${tokens.admin}`);

    expect(res.status).toBe(404);
  });

  it('deletes a subject for admin', async () => {
    const { app, services } = buildApp();
    services.subjectsService.removeSubject.mockResolvedValue({
      id: 7,
      subjectName: 'History',
    });

    const res = await request(app)
      .delete('/api/subjects/7')
      .set('Authorization', `Bearer ${tokens.admin}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(7);
  });

  it('validates group route params', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .get('/api/students/group/%20')
      .set('Authorization', `Bearer ${tokens.admin}`);

    expect(res.status).toBe(400);
  });

  it('returns average age for teachers', async () => {
    const { app, services } = buildApp();
    services.studentsService.calculateAverageAge.mockResolvedValue(22);

    const res = await request(app)
      .get('/api/students/average-age')
      .set('Authorization', `Bearer ${tokens.teacher}`);

    expect(res.status).toBe(200);
    expect(res.body.averageAge).toBe(22);
  });

  it('rejects average age for students', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .get('/api/students/average-age')
      .set('Authorization', `Bearer ${tokens.student}`);

    expect(res.status).toBe(403);
  });

  it('returns students by group for teachers', async () => {
    const { app, services } = buildApp();
    services.studentsService.getStudentsByGroup.mockResolvedValue([
      { id: '1', name: 'Alice' },
    ]);

    const res = await request(app)
      .get('/api/students/group/3')
      .set('Authorization', `Bearer ${tokens.teacher}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('rejects grades by student for unauthorized access', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .get('/api/grades/student/1')
      .set('Authorization', `Bearer ${tokens.otherStudent}`);

    expect(res.status).toBe(403);
  });

  it('returns 404 when grades student is missing', async () => {
    const { app, services } = buildApp();
    services.studentsService.getStudentById.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/grades/student/1')
      .set('Authorization', `Bearer ${tokens.teacher}`);

    expect(res.status).toBe(404);
  });

  it('returns grades by student for teachers', async () => {
    const { app, services } = buildApp();
    services.studentsService.getStudentById.mockResolvedValue({ id: 1 });
    services.gradesService.getGradesByStudentId.mockResolvedValue([
      { id: 1, grade: 90 },
    ]);

    const res = await request(app)
      .get('/api/grades/student/1')
      .set('Authorization', `Bearer ${tokens.teacher}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('creates grade for teacher', async () => {
    const { app, services } = buildApp();
    services.studentsService.getStudentById.mockResolvedValue({ id: 1 });
    services.subjectsService.getById.mockResolvedValue({ id: 2 });
    services.gradesService.addGrade.mockResolvedValue({ id: 9, grade: 95 });

    const res = await request(app)
      .post('/api/grades')
      .set('Authorization', `Bearer ${tokens.teacher}`)
      .send({ studentId: 1, subjectId: 2, grade: 95 });

    expect(res.status).toBe(201);
    expect(res.body.id).toBe(9);
  });

  it('returns 404 when grade student is missing', async () => {
    const { app, services } = buildApp();
    services.studentsService.getStudentById.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/grades')
      .set('Authorization', `Bearer ${tokens.teacher}`)
      .send({ studentId: 999, subjectId: 2, grade: 90 });

    expect(res.status).toBe(404);
  });

  it('validates grade payload', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .post('/api/grades')
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({ studentId: 1 });

    expect(res.status).toBe(400);
  });

  it('rejects grade creation for students', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .post('/api/grades')
      .set('Authorization', `Bearer ${tokens.student}`)
      .send({ studentId: 1, subjectId: 2, grade: 90 });

    expect(res.status).toBe(403);
  });

  it('returns 404 when grade subject is missing', async () => {
    const { app, services } = buildApp();
    services.studentsService.getStudentById.mockResolvedValue({ id: 1 });
    services.subjectsService.getById.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/grades')
      .set('Authorization', `Bearer ${tokens.teacher}`)
      .send({ studentId: 1, subjectId: 2, grade: 90 });

    expect(res.status).toBe(404);
  });

  it('returns grades for current student', async () => {
    const { app, services } = buildApp();
    services.studentsService.getStudentById.mockResolvedValue({ id: 1 });
    services.gradesService.getGradesByStudentId.mockResolvedValue([
      { id: 1, grade: 90 },
    ]);

    const res = await request(app)
      .get('/api/grades/mine')
      .set('Authorization', `Bearer ${tokens.student}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('returns 404 when current student is missing', async () => {
    const { app, services } = buildApp();
    services.studentsService.getStudentById.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/grades/mine')
      .set('Authorization', `Bearer ${tokens.student}`);

    expect(res.status).toBe(404);
  });

  it('rejects grades mine for non-students', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .get('/api/grades/mine')
      .set('Authorization', `Bearer ${tokens.teacher}`);

    expect(res.status).toBe(403);
  });

  it('starts and stops backups for admin', async () => {
    const { app, backupManager } = buildApp();

    const startRes = await request(app)
      .post('/api/backup/start')
      .set('Authorization', `Bearer ${tokens.admin}`);
    const stopRes = await request(app)
      .post('/api/backup/stop')
      .set('Authorization', `Bearer ${tokens.admin}`);

    expect(startRes.status).toBe(200);
    expect(stopRes.status).toBe(200);
    expect(backupManager.start).toHaveBeenCalled();
    expect(backupManager.stop).toHaveBeenCalled();
  });

  it('rejects backup start/stop for non-admin', async () => {
    const { app } = buildApp();

    const startRes = await request(app)
      .post('/api/backup/start')
      .set('Authorization', `Bearer ${tokens.teacher}`);
    const stopRes = await request(app)
      .post('/api/backup/stop')
      .set('Authorization', `Bearer ${tokens.teacher}`);

    expect(startRes.status).toBe(403);
    expect(stopRes.status).toBe(403);
  });

  it('rejects backup endpoints for non-admin', async () => {
    const { app } = buildApp();

    const res = await request(app)
      .get('/api/backup/status')
      .set('Authorization', `Bearer ${tokens.teacher}`);

    expect(res.status).toBe(403);
  });
});

jest.mock('../../src/services/UsersService');
jest.mock('../../src/services/StudentsService');

const bcrypt = require('bcrypt');
const UsersService = require('../../src/services/UsersService');
const StudentsService = require('../../src/services/StudentsService');
const AuthService = require('../../src/services/AuthService');

const createLogger = () => ({
  log: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
});

describe('AuthService', () => {
  beforeEach(() => {
    UsersService.mockReset();
    StudentsService.mockReset();
  });

  it('registers a student and returns token', async () => {
    const mockCreateUser = jest.fn().mockResolvedValue({
      id: 'user-1',
      name: 'Ann',
      surname: 'Lee',
      email: 'ann@example.com',
      role: 'student',
    });
    const mockAddStudent = jest.fn().mockResolvedValue({ id: 'student-1' });

    UsersService.mockImplementation(() => ({ createUser: mockCreateUser }));
    StudentsService.mockImplementation(() => ({ addStudent: mockAddStudent }));

    const client = {
      query: jest.fn().mockResolvedValue({ rows: [] }),
      release: jest.fn(),
    };
    const usersService = {
      findByEmail: jest.fn().mockResolvedValue(null),
      db: { connect: jest.fn().mockResolvedValue(client) },
    };
    const studentsService = { findByUserId: jest.fn() };

    const authService = new AuthService({
      usersService,
      studentsService,
      jwtSecret: 'test-secret',
      saltRounds: 1,
      logger: createLogger(),
    });

    const payload = {
      name: 'Ann',
      surname: 'Lee',
      email: 'ann@example.com',
      password: 'secret',
      age: 20,
      group: '2',
    };

    const result = await authService.registerStudent(payload);

    expect(result.token).toEqual(expect.any(String));
    expect(result.user).toMatchObject({
      email: 'ann@example.com',
      role: 'student',
      studentId: 'student-1',
    });
    expect(client.query).toHaveBeenCalledWith('BEGIN');
    expect(client.query).toHaveBeenCalledWith('COMMIT');
    expect(mockCreateUser).toHaveBeenCalled();
    expect(mockAddStudent).toHaveBeenCalled();
  });

  it('rejects registration for existing user', async () => {
    const usersService = {
      findByEmail: jest.fn().mockResolvedValue({ id: 'exists' }),
      db: { connect: jest.fn() },
    };
    const studentsService = { findByUserId: jest.fn() };
    const authService = new AuthService({
      usersService,
      studentsService,
      jwtSecret: 'test-secret',
      logger: createLogger(),
    });

    await expect(
      authService.registerStudent({
        name: 'Ann',
        surname: 'Lee',
        email: 'ann@example.com',
        password: 'secret',
        age: 20,
        group: '2',
      })
    ).rejects.toMatchObject({ status: 409 });
  });

  it('logs in a student and returns token', async () => {
    const passwordHash = await bcrypt.hash('secret', 1);
    const usersService = {
      findByEmail: jest.fn().mockResolvedValue({
        id: 'user-1',
        name: 'Ann',
        surname: 'Lee',
        email: 'ann@example.com',
        role: 'student',
        passwordHash,
      }),
    };
    const studentsService = {
      findByUserId: jest.fn().mockResolvedValue({ id: 'student-1' }),
    };

    const authService = new AuthService({
      usersService,
      studentsService,
      jwtSecret: 'test-secret',
      saltRounds: 1,
      logger: createLogger(),
    });

    const result = await authService.login('ann@example.com', 'secret');

    expect(result.token).toEqual(expect.any(String));
    expect(result.user.studentId).toBe('student-1');
  });

  it('rejects invalid credentials', async () => {
    const usersService = {
      findByEmail: jest.fn().mockResolvedValue(null),
    };
    const studentsService = { findByUserId: jest.fn() };
    const authService = new AuthService({
      usersService,
      studentsService,
      jwtSecret: 'test-secret',
      logger: createLogger(),
    });

    await expect(
      authService.login('ann@example.com', 'secret')
    ).rejects.toMatchObject({ status: 401 });
  });

  it('rejects invalid password', async () => {
    const passwordHash = await bcrypt.hash('secret', 1);
    const usersService = {
      findByEmail: jest.fn().mockResolvedValue({
        id: 'user-2',
        name: 'Ann',
        surname: 'Lee',
        email: 'ann@example.com',
        role: 'student',
        passwordHash,
      }),
    };
    const studentsService = { findByUserId: jest.fn() };

    const authService = new AuthService({
      usersService,
      studentsService,
      jwtSecret: 'test-secret',
      saltRounds: 1,
      logger: createLogger(),
    });

    await expect(
      authService.login('ann@example.com', 'wrong-pass')
    ).rejects.toMatchObject({ status: 401 });
  });
});

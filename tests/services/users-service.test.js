const UsersService = require('../../src/services/UsersService');

const createLogger = () => ({
  log: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
});

describe('UsersService', () => {
  it('returns role id by name', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({ rows: [{ id: 5 }] }),
    };
    const service = new UsersService({ dbClient: db, logger: createLogger() });

    const result = await service.getRoleIdByName('admin');

    expect(result).toBe(5);
  });

  it('throws when role is missing', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({ rows: [] }),
    };
    const service = new UsersService({ dbClient: db, logger: createLogger() });

    await expect(service.getRoleIdByName('unknown')).rejects.toMatchObject({
      status: 400,
    });
  });

  it('maps user by email', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 'user-1',
            name: 'Ann',
            surname: 'Lee',
            email: 'ann@example.com',
            password_hash: 'hash',
            role_id: 2,
            role_name: 'teacher',
            created_at: new Date('2024-01-03T00:00:00Z'),
            updated_at: new Date('2024-01-03T00:00:00Z'),
          },
        ],
      }),
    };
    const service = new UsersService({ dbClient: db, logger: createLogger() });

    const result = await service.findByEmail('ann@example.com');

    expect(result).toMatchObject({
      id: 'user-1',
      email: 'ann@example.com',
      role: 'teacher',
    });
  });

  it('maps user by id', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 'user-2',
            name: 'Sam',
            surname: 'Doe',
            email: 'sam@example.com',
            password_hash: 'hash',
            role_id: 1,
            role_name: 'admin',
            created_at: new Date('2024-01-04T00:00:00Z'),
            updated_at: new Date('2024-01-04T00:00:00Z'),
          },
        ],
      }),
    };
    const service = new UsersService({ dbClient: db, logger: createLogger() });

    const result = await service.findById('user-2');

    expect(result).toMatchObject({
      id: 'user-2',
      email: 'sam@example.com',
      role: 'admin',
    });
  });

  it('creates user and returns fetched record', async () => {
    const db = { query: jest.fn() };
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 3 }] })
      .mockResolvedValueOnce({ rows: [{ id: 'uuid-1' }] });

    const service = new UsersService({ dbClient: db, logger: createLogger() });
    const findSpy = jest
      .spyOn(service, 'findById')
      .mockResolvedValue({ id: 'uuid-1', email: 'ann@example.com' });

    const result = await service.createUser({
      name: 'Ann',
      surname: 'Lee',
      email: 'ann@example.com',
      passwordHash: 'hash',
      roleName: 'student',
    });

    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('select id from roles'),
      ['student']
    );
    const insertCall = db.query.mock.calls.find((call) =>
      call[0].includes('insert into users')
    );
    expect(insertCall).toBeDefined();
    expect(insertCall[1][0]).toEqual(expect.any(String));
    expect(insertCall[1].slice(1)).toEqual([
      'Ann',
      'Lee',
      'ann@example.com',
      'hash',
      3,
    ]);
    expect(findSpy).toHaveBeenCalledWith('uuid-1');
    expect(result).toMatchObject({ id: 'uuid-1' });
  });
});

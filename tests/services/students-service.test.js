const StudentsService = require('../../src/services/StudentsService');

const createLogger = () => ({
  log: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
});

describe('StudentsService', () => {
  it('adds a student and emits an event', async () => {
    const row = {
      id: 1,
      name: 'Alice',
      age: 20,
      group_name: '3',
      user_id: '8ae954b4-58a7-4fdd-839f-7b320d5d8988',
      created_at: new Date('2024-01-01T10:00:00Z'),
      updated_at: new Date('2024-01-01T10:00:00Z'),
    };
    const db = { query: jest.fn().mockResolvedValue({ rows: [row] }) };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const events = [];
    service.on('student:added', (student) => events.push(student));

    const result = await service.addStudent(
      row.name,
      row.age,
      row.group_name,
      row.user_id
    );

    expect(result).toMatchObject({
      id: '1',
      name: 'Alice',
      age: 20,
      group: '3',
      userId: row.user_id,
    });
    expect(result.createdAt).toBe(row.created_at);
    expect(result.updatedAt).toBe(row.updated_at);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ id: '1', name: 'Alice' });
  });

  it('rejects creation without userId', async () => {
    const db = { query: jest.fn() };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const errors = [];
    service.on('student:error', (error) => errors.push(error));

    await expect(
      service.addStudent('Bob', 19, '1', undefined)
    ).rejects.toMatchObject({ status: 400 });
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toBe('userId is required to create a student');
  });

  it('rejects removal when student is missing', async () => {
    const db = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    await expect(service.removeStudent(999)).rejects.toMatchObject({
      status: 404,
    });
  });

  it('removes a student and emits an event', async () => {
    const row = {
      id: 3,
      name: 'Mia',
      age: 19,
      group_name: '2',
      user_id: '7a0c8a2b-601f-4b52-9445-4a6a6e8a6a03',
      created_at: new Date('2024-01-07T10:00:00Z'),
      updated_at: new Date('2024-01-07T10:00:00Z'),
    };
    const db = { query: jest.fn().mockResolvedValue({ rows: [row] }) };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const events = [];
    service.on('student:removed', (student) => events.push(student));

    const result = await service.removeStudent(row.id);

    expect(result).toMatchObject({
      id: '3',
      name: 'Mia',
      group: '2',
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ id: '3', name: 'Mia' });
  });

  it('updates a student and emits an event', async () => {
    const row = {
      id: 2,
      name: 'Bob',
      age: 22,
      group_name: '1',
      user_id: '4af5c4f6-3f6e-4c3f-9f0c-2ed10f1bb4a0',
      created_at: new Date('2024-01-05T10:00:00Z'),
      updated_at: new Date('2024-01-06T10:00:00Z'),
    };
    const db = { query: jest.fn().mockResolvedValue({ rows: [row] }) };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const events = [];
    service.on('student:updated', (student) => events.push(student));

    const result = await service.updateStudent(2, { name: 'Bob', age: 22 });

    expect(result).toMatchObject({
      id: '2',
      name: 'Bob',
      age: 22,
      group: '1',
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ id: '2', name: 'Bob' });
  });

  it('rejects update when student is missing', async () => {
    const db = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const errors = [];
    service.on('student:error', (error) => errors.push(error));

    await expect(
      service.updateStudent(404, { name: 'Unknown' })
    ).rejects.toMatchObject({ status: 404 });
    expect(errors).toHaveLength(1);
  });

  it('rejects update when no fields provided', async () => {
    const db = { query: jest.fn() };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    await expect(service.updateStudent(1, {})).rejects.toMatchObject({
      status: 400,
    });
  });

  it('returns a student by id and emits an event', async () => {
    const row = {
      id: 4,
      name: 'Nina',
      age: 20,
      group_name: '5',
      user_id: 'f2d0c1b5-7c3d-4b3f-8bf7-0f6b61e0e3bf',
      created_at: new Date('2024-01-08T10:00:00Z'),
      updated_at: new Date('2024-01-08T10:00:00Z'),
    };
    const db = { query: jest.fn().mockResolvedValue({ rows: [row] }) };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const events = [];
    service.on('student:retrieved', (payload) => events.push(payload));

    const result = await service.getStudentById('4');

    expect(result).toMatchObject({ id: '4', name: 'Nina', group: '5' });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ id: '4', student: result });
  });

  it('returns null when student is missing by id', async () => {
    const db = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const events = [];
    service.on('student:retrieved', (payload) => events.push(payload));

    const result = await service.getStudentById('999');

    expect(result).toBeNull();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ id: '999', student: null });
  });

  it('lists students by group and emits an event', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 5,
            name: 'Alex',
            age: 21,
            group_name: '7',
            user_id: '9c0f0f5e-32d2-4e54-b9e1-4b0f5e5c7c9b',
            created_at: new Date('2024-01-09T10:00:00Z'),
            updated_at: new Date('2024-01-09T10:00:00Z'),
          },
        ],
      }),
    };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const events = [];
    service.on('student:group', (payload) => events.push(payload));

    const result = await service.getStudentsByGroup('7');

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: '5', group: '7' });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ group: '7' });
  });

  it('lists all students and emits an event', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 6,
            name: 'Kate',
            age: 23,
            group_name: '8',
            user_id: 'd5a2a4a0-9d8f-4a2c-a6fb-2f4d8246ebf2',
            created_at: new Date('2024-01-10T10:00:00Z'),
            updated_at: new Date('2024-01-10T10:00:00Z'),
          },
        ],
      }),
    };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const events = [];
    service.on('student:list', (payload) => events.push(payload));

    const result = await service.getAllStudents();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: '6', group: '8' });
    expect(events).toHaveLength(1);
    expect(events[0]).toHaveLength(1);
  });

  it('calculates average age and emits an event', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [{ average: 21.5 }],
      }),
    };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const events = [];
    service.on('student:average', (avg) => events.push(avg));

    const result = await service.calculateAverageAge();

    expect(result).toBe(21.5);
    expect(events).toHaveLength(1);
    expect(events[0]).toBe(21.5);
  });

  it('returns zero average age when result is null', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [{ average: null }],
      }),
    };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const result = await service.calculateAverageAge();

    expect(result).toBe(0);
  });

  it('finds a student by user id', async () => {
    const row = {
      id: 7,
      name: 'Omar',
      age: 22,
      group_name: '9',
      user_id: '2b50a2aa-5d5d-4f06-9f84-70f0a5ad3c0e',
      created_at: new Date('2024-01-11T10:00:00Z'),
      updated_at: new Date('2024-01-11T10:00:00Z'),
    };
    const db = { query: jest.fn().mockResolvedValue({ rows: [row] }) };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const result = await service.findByUserId(row.user_id);

    expect(result).toMatchObject({ id: '7', userId: row.user_id });
  });

  it('replaces all students in a transaction', async () => {
    const row1 = {
      id: 1,
      name: 'Alice',
      age: 20,
      group_name: '3',
      user_id: 'c2f5a12e-9b0e-4a2f-bd57-5c8c2a5f0f12',
      created_at: new Date('2024-01-10T10:00:00Z'),
      updated_at: new Date('2024-01-10T10:00:00Z'),
    };
    const row2 = {
      id: 2,
      name: 'Bob',
      age: 21,
      group_name: '2',
      user_id: 'a5f8d7b1-4c2e-4c8c-9cf9-9b989bf4d5a0',
      created_at: new Date('2024-01-10T10:00:00Z'),
      updated_at: new Date('2024-01-10T10:00:00Z'),
    };
    const client = {
      query: jest.fn(),
      release: jest.fn(),
    };
    client.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [row1] })
      .mockResolvedValueOnce({ rows: [row2] })
      .mockResolvedValueOnce({ rows: [] });

    const db = { connect: jest.fn().mockResolvedValue(client) };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const events = [];
    service.on('student:replaced', (students) => events.push(students));

    const result = await service.replaceAll([
      { name: 'Alice', age: 20, group: '3', userId: row1.user_id },
      { name: 'Bob', age: 21, group: '2', userId: row2.user_id },
    ]);

    expect(client.query).toHaveBeenCalledWith('BEGIN');
    expect(client.query).toHaveBeenCalledWith(
      'TRUNCATE students RESTART IDENTITY CASCADE'
    );
    expect(client.query).toHaveBeenCalledWith('COMMIT');
    expect(client.release).toHaveBeenCalled();
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ id: '1', name: 'Alice' });
    expect(events).toHaveLength(1);
    expect(events[0]).toHaveLength(2);
  });

  it('rolls back when replaceAll fails', async () => {
    const client = {
      query: jest.fn(),
      release: jest.fn(),
    };
    client.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockRejectedValueOnce(new Error('Insert failed'))
      .mockResolvedValueOnce({ rows: [] });

    const db = { connect: jest.fn().mockResolvedValue(client) };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    const errors = [];
    service.on('student:error', (error) => errors.push(error));

    await expect(
      service.replaceAll([
        {
          name: 'Alice',
          age: 20,
          group: '3',
          userId: 'c2f5a12e-9b0e-4a2f-bd57-5c8c2a5f0f12',
        },
      ])
    ).rejects.toThrow('Failed to replace students: Insert failed');
    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
    expect(client.release).toHaveBeenCalled();
    expect(errors).toHaveLength(1);
  });

  it('rejects replaceAll when input is not an array', async () => {
    const db = { query: jest.fn() };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    await expect(service.replaceAll('invalid')).rejects.toThrow(
      'New students collection must be an array'
    );
  });

  it('rejects replaceAll when userId is missing', async () => {
    const db = { query: jest.fn() };
    const service = new StudentsService({
      dbClient: db,
      logger: createLogger(),
    });

    await expect(
      service.replaceAll([{ name: 'Alice', age: 20, group: '1' }])
    ).rejects.toMatchObject({ status: 400 });
  });
});

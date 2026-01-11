const SubjectsService = require('../../src/services/SubjectsService');

const createLogger = () => ({
  log: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
});

describe('SubjectsService', () => {
  it('returns mapped subjects list', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 1,
            subject_name: 'Math',
            created_at: new Date('2024-01-01T00:00:00Z'),
          },
        ],
      }),
    };
    const service = new SubjectsService({
      dbClient: db,
      logger: createLogger(),
    });

    const result = await service.getAll();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 1, subjectName: 'Math' });
  });

  it('creates a subject', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 2,
            subject_name: 'Physics',
            created_at: new Date('2024-01-02T00:00:00Z'),
          },
        ],
      }),
    };
    const service = new SubjectsService({
      dbClient: db,
      logger: createLogger(),
    });

    const result = await service.createSubject('Physics');

    expect(result).toMatchObject({ id: 2, subjectName: 'Physics' });
  });

  it('returns a subject by id', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 5,
            subject_name: 'Chemistry',
            created_at: new Date('2024-01-05T00:00:00Z'),
          },
        ],
      }),
    };
    const service = new SubjectsService({
      dbClient: db,
      logger: createLogger(),
    });

    const result = await service.getById(5);

    expect(result).toMatchObject({ id: 5, subjectName: 'Chemistry' });
  });

  it('returns null when removing missing subject', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({ rows: [] }),
    };
    const service = new SubjectsService({
      dbClient: db,
      logger: createLogger(),
    });

    const result = await service.removeSubject(999);

    expect(result).toBeNull();
  });

  it('removes a subject', async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 3,
            subject_name: 'History',
            created_at: new Date('2024-01-06T00:00:00Z'),
          },
        ],
      }),
    };
    const service = new SubjectsService({
      dbClient: db,
      logger: createLogger(),
    });

    const result = await service.removeSubject(3);

    expect(result).toMatchObject({ id: 3, subjectName: 'History' });
  });
});

jest.mock('fs/promises', () => ({
  readdir: jest.fn(),
  readFile: jest.fn(),
}));

const fs = require('fs/promises');
const BackupReporter = require('../../src/backup-reporter');

describe('BackupReporter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('filters and sorts backup files', async () => {
    fs.readdir.mockResolvedValue([
      '100.backup.json',
      'note.txt',
      '10.backup.json',
      'bad.backup.json',
    ]);

    const reporter = new BackupReporter({
      backupDir: '/tmp/backups',
      logger: { log: jest.fn(), error: jest.fn() },
    });

    const files = await reporter.listBackupFiles();

    expect(files).toEqual([
      { file: 'bad.backup.json', timestamp: 0 },
      { file: '10.backup.json', timestamp: 10 },
      { file: '100.backup.json', timestamp: 100 },
    ]);
  });

  it('gathers stats from backup files', async () => {
    fs.readdir.mockResolvedValue(['10.backup.json', '20.backup.json']);
    fs.readFile
      .mockResolvedValueOnce(JSON.stringify([{ id: '1' }, { id: '2' }]))
      .mockResolvedValueOnce(JSON.stringify([{ id: '1' }]));

    const reporter = new BackupReporter({
      backupDir: '/tmp/backups',
      logger: { log: jest.fn(), error: jest.fn() },
    });

    const stats = await reporter.gatherStats();

    expect(stats.totalFiles).toBe(2);
    expect(stats.latestFile.name).toBe('20.backup.json');
    expect(stats.averageStudents).toBe(1.5);
    expect(stats.studentsById).toEqual(
      expect.arrayContaining([
        { id: '1', amount: 2 },
        { id: '2', amount: 1 },
      ])
    );
  });
});

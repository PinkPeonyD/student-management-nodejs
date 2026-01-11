jest.mock('fs/promises', () => ({
  mkdir: jest.fn().mockResolvedValue(),
  writeFile: jest.fn().mockResolvedValue(),
}));

const fs = require('fs/promises');
const BackupManager = require('../../src/backup-manager');

const createLogger = () => ({
  log: jest.fn(),
  error: jest.fn(),
});

describe('BackupManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('writes backup and emits success', async () => {
    const manager = new BackupManager(() => [{ id: 1 }], {
      backupDir: '/tmp/backups',
      logger: createLogger(),
    });

    const events = [];
    manager.on('backup:success', (payload) => events.push(payload));

    await manager.runBackup();

    expect(fs.writeFile).toHaveBeenCalledTimes(1);
    const [filePath, payload] = fs.writeFile.mock.calls[0];
    expect(filePath).toMatch(/\.backup\.json$/);
    expect(JSON.parse(payload)).toEqual([{ id: 1 }]);
    expect(events).toHaveLength(1);
    expect(events[0].count).toBe(1);
  });

  it('skips backup when pending', async () => {
    const manager = new BackupManager(() => [{ id: 1 }], {
      backupDir: '/tmp/backups',
      logger: createLogger(),
    });
    manager.pending = true;

    const skipped = [];
    manager.on('backup:skipped', (count) => skipped.push(count));

    await manager.runBackup();

    expect(fs.writeFile).not.toHaveBeenCalled();
    expect(skipped).toHaveLength(1);
    expect(skipped[0]).toBe(1);
  });

  it('stops and errors after too many pending intervals', async () => {
    const manager = new BackupManager(() => [{ id: 1 }], {
      backupDir: '/tmp/backups',
      logger: createLogger(),
      maxPendingIntervals: 2,
    });
    manager.pending = true;
    manager.pendingIntervals = 1;
    manager.intervalId = 123;

    const errors = [];
    const stopped = [];
    manager.on('backup:error', (err) => errors.push(err));
    manager.on('backup:stopped', () => stopped.push(true));

    await expect(manager.runBackup()).rejects.toThrow(
      'Backup operation stuck for 2 intervals'
    );

    expect(errors).toHaveLength(1);
    expect(stopped).toHaveLength(1);
  });
});

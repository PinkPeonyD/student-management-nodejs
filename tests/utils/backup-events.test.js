const { EventEmitter } = require('events');
const attachBackupEvents = require('../../src/utils/backup-events');

describe('attachBackupEvents', () => {
  it('logs backup lifecycle events', () => {
    const manager = new EventEmitter();
    const logger = {
      log: jest.fn(),
      error: jest.fn(),
    };

    attachBackupEvents(manager, logger);

    const timestamp = Date.parse('2024-01-01T00:00:00Z');
    manager.emit('backup:success', {
      filePath: '/tmp/1.backup.json',
      timestamp,
      count: 2,
    });
    manager.emit('backup:skipped', 3);
    manager.emit('backup:error', new Error('fail'));
    manager.emit('backup:stopped');

    expect(logger.log).toHaveBeenCalledWith('backup:success', {
      filePath: '/tmp/1.backup.json',
      timestamp: new Date(timestamp).toISOString(),
      count: 2,
    });
    expect(logger.log).toHaveBeenCalledWith('backup:skipped', 3);
    expect(logger.log).toHaveBeenCalledWith('backup:stopped');
    expect(logger.error).toHaveBeenCalledWith('backup:error', 'fail');
  });
});

function attachBackupEvents(backupManager, logger = console) {
  backupManager.on('backup:success', ({ filePath, timestamp, count }) => {
    logger.log('backup:success', {
      filePath,
      timestamp: new Date(timestamp).toISOString(),
      count,
    });
  });

  backupManager.on('backup:error', (error) =>
    logger.error('backup:error', error.message)
  );

  backupManager.on('backup:skipped', (skipped) =>
    logger.log('backup:skipped', skipped)
  );

  backupManager.on('backup:stopped', () => logger.log('backup:stopped'));
}

module.exports = attachBackupEvents;

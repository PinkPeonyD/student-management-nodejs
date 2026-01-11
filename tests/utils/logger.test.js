const fs = require('fs');
const os = require('os');
const path = require('path');
const Logger = require('../../src/utils/Logger');

const waitForLogLines = async (filePath, minLines = 1) => {
  let lines = [];
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (fs.existsSync(filePath)) {
      const contents = fs.readFileSync(filePath, 'utf8');
      lines = contents.split('\n').filter(Boolean);
      if (lines.length >= minLines) {
        return lines;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return lines;
};

describe('Logger', () => {
  it('writes combined and error logs in production', async () => {
    const logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'logger-prod-'));
    try {
      const logger = new Logger(false, false, {
        env: 'production',
        logDir,
        level: 'debug',
      });

      logger.log('log message');
      logger.info('info message');
      logger.warn('warn message');
      logger.error('error message');
      logger.debug('debug message');
      logger.fatal('fatal message');

      const combinedPath = path.join(logDir, 'combined.log');
      const errorPath = path.join(logDir, 'error.log');

      const combinedLines = await waitForLogLines(combinedPath, 6);
      const errorLines = await waitForLogLines(errorPath, 2);

      expect(combinedLines.length).toBeGreaterThanOrEqual(6);
      expect(errorLines.length).toBeGreaterThanOrEqual(2);

      const combinedEntries = combinedLines.map((line) => JSON.parse(line));
      const combinedMessages = combinedEntries.map((entry) => entry.message);

      expect(combinedMessages).toEqual(
        expect.arrayContaining([
          'log message',
          'info message',
          'warn message',
          'error message',
          'debug message',
          'FATAL: fatal message',
        ])
      );

      const errorEntries = errorLines.map((line) => JSON.parse(line));
      const errorMessages = errorEntries.map((entry) => entry.message);

      expect(errorMessages).toEqual(
        expect.arrayContaining(['error message', 'FATAL: fatal message'])
      );
      for (const message of [
        'log message',
        'info message',
        'warn message',
        'debug message',
      ]) {
        expect(errorMessages).not.toContain(message);
      }
      for (const entry of errorEntries) {
        expect(entry.level).toBe('error');
      }
    } finally {
      fs.rmSync(logDir, { recursive: true, force: true });
    }
  });

  it('uses debug level when verbose log is called', async () => {
    const logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'logger-verbose-'));
    try {
      const logger = new Logger(true, false, {
        env: 'production',
        logDir,
        level: 'debug',
      });

      logger.log('verbose message');

      const combinedPath = path.join(logDir, 'combined.log');
      const combinedLines = await waitForLogLines(combinedPath, 1);

      expect(combinedLines.length).toBeGreaterThanOrEqual(1);
      const entry = JSON.parse(combinedLines[0]);
      expect(entry.message).toBe('verbose message');
      expect(entry.level).toBe('debug');
    } finally {
      fs.rmSync(logDir, { recursive: true, force: true });
    }
  });

  it('logs to console in development', async () => {
    const stdout = console._stdout || process.stdout;
    const writeSpy = jest.spyOn(stdout, 'write').mockImplementation(() => true);
    try {
      const logger = new Logger(false, false, {
        env: 'development',
        level: 'info',
      });

      logger.info('hello dev');

      await new Promise((resolve) => setTimeout(resolve, 20));
      const wroteMessage = writeSpy.mock.calls.some(([chunk]) =>
        chunk.toString().includes('hello dev')
      );

      expect(wroteMessage).toBe(true);
    } finally {
      writeSpy.mockRestore();
    }
  });

  it('suppresses output in quiet mode', async () => {
    const stdout = console._stdout || process.stdout;
    const stderr = console._stderr || process.stderr;
    const stdoutSpy = jest
      .spyOn(stdout, 'write')
      .mockImplementation(() => true);
    const stderrSpy = jest
      .spyOn(stderr, 'write')
      .mockImplementation(() => true);
    try {
      const logger = new Logger(false, true, {
        env: 'development',
        level: 'debug',
      });

      logger.log('quiet log');
      logger.info('quiet info');
      logger.warn('quiet warn');
      logger.error('quiet error');
      logger.debug('quiet debug');
      logger.fatal('quiet fatal');

      await new Promise((resolve) => setTimeout(resolve, 20));
      const wroteQuiet = [stdoutSpy, stderrSpy].some((spy) =>
        spy.mock.calls.some(([chunk]) => chunk.toString().includes('quiet'))
      );

      expect(wroteQuiet).toBe(false);
    } finally {
      stdoutSpy.mockRestore();
      stderrSpy.mockRestore();
    }
  });
});

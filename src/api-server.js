const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const StudentsService = require('./services/StudentsService');
const BackupManager = require('./backup-manager');
const Logger = require('./utils/Logger');
const createStudentsRouter = require('./routes/students.router');
const attachStudentEvents = require('./utils/student-events');
const attachBackupEvents = require('./utils/backup-events');
const errorHandler = require('./middleware/error-handler');

dotenv.config();

const PORT = process.env.PORT || 3001;
const BACKUP_DIR = path.join(__dirname, '..', 'backups');
const logger = new Logger(false, false);

async function bootstrap() {
  const studentsService = new StudentsService({ logger });

  const backupManager = new BackupManager(
    () => studentsService.getAllStudents(),
    {
      backupDir: BACKUP_DIR,
      logger,
    }
  );

  attachStudentEvents(studentsService, logger);
  attachBackupEvents(backupManager, logger);

  const app = express();
  app.use(
    cors({
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (req, res) => {
    res.json({ status: 'ok', message: 'Student Management API' });
  });

  app.use('/api/students', createStudentsRouter(studentsService));

  app.post('/api/backup/start', async (req, res, next) => {
    try {
      if (backupManager.intervalId) {
        return res
          .status(200)
          .json({ status: 'running', message: 'Backup already running' });
      }
      await backupManager.start();
      res.status(200).json({ status: 'running' });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/backup/stop', (req, res) => {
    backupManager.stop();
    res.json({ status: 'stopped' });
  });

  app.get('/api/backup/status', (req, res) => {
    res.json({
      status: backupManager.intervalId ? 'running' : 'stopped',
      intervalMs: backupManager.intervalMs,
    });
  });

  app.use((req, res) => {
    res.status(404).json({ error: 'Not Found' });
  });

  app.use(errorHandler);

  app.listen(PORT, () => {
    logger.log(`API server listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((error) => {
  logger.error('Failed to start API server:', error.message);
  process.exit(1);
});

const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const StudentsService = require('./services/StudentsService');
const UsersService = require('./services/UsersService');
const AuthService = require('./services/AuthService');
const SubjectsService = require('./services/SubjectsService');
const GradesService = require('./services/GradesService');
const BackupManager = require('./backup-manager');
const Logger = require('./utils/Logger');
const createStudentsRouter = require('./routes/students.router');
const createAuthRouter = require('./routes/auth.router');
const createSubjectsRouter = require('./routes/subjects.router');
const createGradesRouter = require('./routes/grades.router');
const authenticate = require('./middleware/auth');
const { authorizeRoles } = require('./middleware/authorize');
const attachStudentEvents = require('./utils/student-events');
const attachBackupEvents = require('./utils/backup-events');
const errorHandler = require('./middleware/error-handler');

const PORT = process.env.PORT || 3001;
const BACKUP_DIR = path.join(__dirname, '..', 'backups');
const logger = new Logger(false, false);

async function bootstrap() {
  const studentsService = new StudentsService({ logger });
  const usersService = new UsersService({ logger });
  const authService = new AuthService({
    usersService,
    studentsService,
    logger,
  });
  const subjectsService = new SubjectsService({ logger });
  const gradesService = new GradesService({ logger });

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

  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/students', createStudentsRouter(studentsService));
  app.use('/api/subjects', createSubjectsRouter(subjectsService));
  app.use(
    '/api/grades',
    createGradesRouter(gradesService, studentsService, subjectsService)
  );

  app.post(
    '/api/backup/start',
    authenticate,
    authorizeRoles('admin'),
    async (req, res, next) => {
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
    }
  );

  app.post(
    '/api/backup/stop',
    authenticate,
    authorizeRoles('admin'),
    (req, res) => {
      backupManager.stop();
      res.json({ status: 'stopped' });
    }
  );

  app.get(
    '/api/backup/status',
    authenticate,
    authorizeRoles('admin'),
    (req, res) => {
      res.json({
        status: backupManager.intervalId ? 'running' : 'stopped',
        intervalMs: backupManager.intervalMs,
      });
    }
  );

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

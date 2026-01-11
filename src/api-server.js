const dotenv = require('dotenv');
dotenv.config();

const path = require('path');
const StudentsService = require('./services/StudentsService');
const UsersService = require('./services/UsersService');
const AuthService = require('./services/AuthService');
const SubjectsService = require('./services/SubjectsService');
const GradesService = require('./services/GradesService');
const BackupManager = require('./backup-manager');
const Logger = require('./utils/Logger');
const attachStudentEvents = require('./utils/student-events');
const attachBackupEvents = require('./utils/backup-events');
const createApp = require('./app');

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

  const app = createApp({
    logger,
    services: {
      studentsService,
      authService,
      subjectsService,
      gradesService,
    },
    backupManager,
  });

  app.listen(PORT, () => {
    logger.log(`API server listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((error) => {
  logger.error('Failed to start API server:', error.message);
  process.exit(1);
});

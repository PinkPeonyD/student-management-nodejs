const express = require('express');
const cors = require('cors');
const compression = require('compression');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./docs/openapi.json');
const createStudentsRouter = require('./routes/students.router');
const createAuthRouter = require('./routes/auth.router');
const createSubjectsRouter = require('./routes/subjects.router');
const createGradesRouter = require('./routes/grades.router');
const authenticate = require('./middleware/auth');
const { authorizeRoles } = require('./middleware/authorize');
const createErrorHandler = require('./middleware/error-handler');

const requestLogger = (logger) => (req, res, next) => {
  const startedAt = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    const status = res.statusCode;
    const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
    if (logger && typeof logger[level] === 'function') {
      logger[level](
        `${req.method} ${req.originalUrl} ${status} ${durationMs}ms`
      );
    } else if (logger && typeof logger.log === 'function') {
      logger.log(`${req.method} ${req.originalUrl} ${status} ${durationMs}ms`);
    }
  });

  next();
};

const createApp = ({
  logger = console,
  services = {},
  backupManager,
  enableStatusMonitor = true,
  enableSwagger = true,
} = {}) => {
  const { studentsService, authService, subjectsService, gradesService } =
    services;

  if (!studentsService || !authService || !subjectsService || !gradesService) {
    throw new Error('Missing required service dependencies');
  }

  if (!backupManager) {
    throw new Error('backupManager is required');
  }

  const app = express();

  app.use(
    cors({
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
    })
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger(logger));

  if (enableStatusMonitor) {
    const statusMonitor = require('express-status-monitor');
    const monitor = statusMonitor();
    app.use('/status', authenticate, authorizeRoles('admin', 'moderator'));
    app.use(monitor);
  }

  if (enableSwagger) {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  }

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

  app.use(createErrorHandler(logger));

  return app;
};

module.exports = createApp;

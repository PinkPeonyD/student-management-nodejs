const { Router } = require('express');
const GradesController = require('../controllers/grades.controller');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/auth');
const { authorizeRoles, allowSelfOrRoles } = require('../middleware/authorize');
const {
  createGradeSchema,
  studentIdParamSchema,
} = require('../validation/grade-schema');

const createGradesRouter = (
  gradesService,
  studentsService,
  subjectsService
) => {
  const router = Router();
  const controller = new GradesController(
    gradesService,
    studentsService,
    subjectsService
  );

  router.use(authenticate);

  router.get(
    '/student/:id',
    validate(studentIdParamSchema, 'params'),
    allowSelfOrRoles((req) => req.params.id, 'teacher', 'admin'),
    controller.getByStudent
  );

  router.get('/mine', authorizeRoles('student'), controller.getMine);

  router.post(
    '/',
    authorizeRoles('teacher', 'admin'),
    validate(createGradeSchema),
    controller.create
  );

  return router;
};

module.exports = createGradesRouter;

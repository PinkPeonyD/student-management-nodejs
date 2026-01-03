const { Router } = require('express');
const StudentsController = require('../controllers/students.controller');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/auth');
const { authorizeRoles, allowSelfOrRoles } = require('../middleware/authorize');
const {
  createStudentSchema,
  updateStudentSchema,
  replaceStudentsSchema,
  idParamSchema,
  groupParamSchema,
} = require('../validation/student-schema');

const createStudentsRouter = (service) => {
  const router = Router();
  const controller = new StudentsController(service);

  router.use(authenticate);

  router.get('/', authorizeRoles('teacher', 'admin'), controller.getAll);
  router.post(
    '/',
    authorizeRoles('admin'),
    validate(createStudentSchema),
    controller.create
  );
  router.put(
    '/',
    authorizeRoles('admin'),
    validate(replaceStudentsSchema),
    controller.replaceAll
  );

  router.get(
    '/group/:id',
    authorizeRoles('teacher', 'admin'),
    validate(groupParamSchema, 'params'),
    controller.getByGroup
  );
  router.get(
    '/average-age',
    authorizeRoles('teacher', 'admin'),
    controller.averageAge
  );
  router.get(
    '/:id',
    validate(idParamSchema, 'params'),
    allowSelfOrRoles((req) => req.params.id, 'teacher', 'admin'),
    controller.getById
  );
  router.put(
    '/:id',
    authorizeRoles('admin'),
    validate(idParamSchema, 'params'),
    validate(updateStudentSchema),
    controller.update
  );
  router.delete(
    '/:id',
    authorizeRoles('admin'),
    validate(idParamSchema, 'params'),
    controller.remove
  );

  return router;
};

module.exports = createStudentsRouter;

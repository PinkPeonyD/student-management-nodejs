const { Router } = require('express');
const SubjectsController = require('../controllers/subjects.controller');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/authorize');
const {
  subjectSchema,
  subjectIdParamSchema,
} = require('../validation/subject-schema');

const createSubjectsRouter = (service) => {
  const router = Router();
  const controller = new SubjectsController(service);

  router.use(authenticate);

  router.get('/', controller.getAll);
  router.post(
    '/',
    authorizeRoles('admin'),
    validate(subjectSchema),
    controller.create
  );
  router.delete(
    '/:id',
    authorizeRoles('admin'),
    validate(subjectIdParamSchema, 'params'),
    controller.remove
  );

  return router;
};

module.exports = createSubjectsRouter;

const { Router } = require('express');
const StudentsController = require('../controllers/students.controller');
const validate = require('../middleware/validate');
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

  router.get('/', controller.getAll);
  router.post('/', validate(createStudentSchema), controller.create);
  router.put('/', validate(replaceStudentsSchema), controller.replaceAll);

  router.get(
    '/group/:id',
    validate(groupParamSchema, 'params'),
    controller.getByGroup
  );
  router.get('/average-age', controller.averageAge);
  router.get('/:id', validate(idParamSchema, 'params'), controller.getById);
  router.put(
    '/:id',
    validate(idParamSchema, 'params'),
    validate(updateStudentSchema),
    controller.update
  );
  router.delete('/:id', validate(idParamSchema, 'params'), controller.remove);

  return router;
};

module.exports = createStudentsRouter;

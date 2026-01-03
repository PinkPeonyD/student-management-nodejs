const { Router } = require('express');
const AuthController = require('../controllers/auth.controller');
const validate = require('../middleware/validate');
const { registerSchema, loginSchema } = require('../validation/auth-schema');

const createAuthRouter = (authService) => {
  const router = Router();
  const controller = new AuthController(authService);

  router.post('/register', validate(registerSchema), controller.register);
  router.post('/login', validate(loginSchema), controller.login);

  return router;
};

module.exports = createAuthRouter;

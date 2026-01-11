class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  register = async (req, res, next) => {
    try {
      const result = await this.authService.registerStudent(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  login = async (req, res, next) => {
    try {
      const result = await this.authService.login(
        req.body.email,
        req.body.password
      );
      res.json(result);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = AuthController;

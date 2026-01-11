class SubjectsController {
  constructor(service) {
    this.service = service;
  }

  getAll = async (_req, res, next) => {
    try {
      const subjects = await this.service.getAll();
      res.json(subjects);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const subject = await this.service.createSubject(req.body.subject_name);
      res.status(201).json(subject);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req, res, next) => {
    try {
      const removed = await this.service.removeSubject(req.params.id);
      if (!removed) {
        const err = new Error(`Subject with id ${req.params.id} not found`);
        err.status = 404;
        throw err;
      }
      res.json(removed);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = SubjectsController;

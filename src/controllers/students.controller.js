class StudentsController {
  constructor(service) {
    this.service = service;
  }

  getAll = async (_req, res, next) => {
    try {
      const students = await this.service.getAllStudents();
      res.json(students);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const student = await this.service.getStudentById(req.params.id);
      if (!student) {
        const error = new Error(`Student with id ${req.params.id} not found`);
        error.status = 404;
        throw error;
      }
      res.json(student);
    } catch (error) {
      next(error);
    }
  };

  getByGroup = async (req, res, next) => {
    try {
      const students = await this.service.getStudentsByGroup(req.params.id);
      res.json(students);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const student = await this.service.addStudent(
        req.body.name,
        req.body.age,
        req.body.group,
        req.body.userId
      );
      res.status(201).json(student);
    } catch (error) {
      next(error);
    }
  };

  replaceAll = async (req, res, next) => {
    try {
      const sanitized = req.body.map((s) => ({
        name: s.name,
        age: s.age,
        group: s.group,
        userId: s.userId,
      }));
      const replaced = await this.service.replaceAll(sanitized);
      res.json(replaced);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const payload = {};
      if (req.body.name !== undefined) payload.name = req.body.name;
      if (req.body.age !== undefined) payload.age = req.body.age;
      if (req.body.group !== undefined) payload.group = req.body.group;
      if (req.body.userId !== undefined) payload.userId = req.body.userId;

      const updated = await this.service.updateStudent(req.params.id, payload);
      res.json(updated);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req, res, next) => {
    try {
      await this.service.removeStudent(req.params.id);
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  };

  averageAge = async (_req, res, next) => {
    try {
      const averageAge = await this.service.calculateAverageAge();
      res.json({ averageAge });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = StudentsController;

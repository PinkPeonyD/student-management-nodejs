class GradesController {
  constructor(gradesService, studentsService, subjectsService) {
    this.gradesService = gradesService;
    this.studentsService = studentsService;
    this.subjectsService = subjectsService;
  }

  getByStudent = async (req, res, next) => {
    try {
      const studentId = Number(req.params.id);
      const student = await this.studentsService.getStudentById(studentId);
      if (!student) {
        const error = new Error(`Student with id ${studentId} not found`);
        error.status = 404;
        throw error;
      }

      const grades = await this.gradesService.getGradesByStudentId(studentId);
      res.json(grades);
    } catch (error) {
      next(error);
    }
  };

  getMine = async (req, res, next) => {
    try {
      if (!req.user?.studentId) {
        const error = new Error('Only students can view personal grades');
        error.status = 403;
        throw error;
      }
      req.params.id = req.user.studentId;
      return this.getByStudent(req, res, next);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const { studentId, subjectId, grade, evaluatedAt } = req.body;
      const student = await this.studentsService.getStudentById(studentId);
      if (!student) {
        const error = new Error(`Student with id ${studentId} not found`);
        error.status = 404;
        throw error;
      }

      const subject = await this.subjectsService.getById(subjectId);
      if (!subject) {
        const error = new Error(`Subject with id ${subjectId} not found`);
        error.status = 404;
        throw error;
      }

      const created = await this.gradesService.addGrade({
        studentId,
        subjectId,
        grade,
        evaluatedAt,
        teacherId: req.user?.sub || null,
      });

      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = GradesController;

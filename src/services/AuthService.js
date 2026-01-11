const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const UsersService = require('./UsersService');
const StudentsService = require('./StudentsService');

class AuthService {
  constructor(options = {}) {
    const {
      usersService,
      studentsService,
      logger,
      jwtSecret = process.env.JWT_SECRET,
      jwtExpiresIn = process.env.JWT_EXPIRES_IN || '2h',
      saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10),
    } = options;

    if (!usersService || !studentsService) {
      throw new Error('AuthService requires usersService and studentsService');
    }
    if (!jwtSecret) {
      throw new Error('JWT_SECRET must be configured');
    }

    this.usersService = usersService;
    this.studentsService = studentsService;
    this.jwtSecret = jwtSecret;
    this.jwtExpiresIn = jwtExpiresIn;
    this.saltRounds = saltRounds;
    this.logger = logger || console;
  }

  toPublicUser(user, studentId) {
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      surname: user.surname,
      email: user.email,
      role: user.role,
      studentId,
    };
  }

  generateToken(user, studentId) {
    return jwt.sign(
      {
        sub: user.id,
        role: user.role,
        name: user.name,
        surname: user.surname,
        email: user.email,
        studentId,
      },
      this.jwtSecret,
      { expiresIn: this.jwtExpiresIn }
    );
  }

  async registerStudent(payload) {
    const { name, surname, email, password, age, group } = payload;
    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      if (this.logger?.warn) {
        this.logger.warn(`Registration blocked for existing email: ${email}`);
      }
      const error = new Error('User with this email already exists');
      error.status = 409;
      throw error;
    }

    const client = await this.usersService.db.connect();
    try {
      await client.query('BEGIN');

      const txUsersService = new UsersService({
        dbClient: client,
        logger: this.logger,
      });
      const txStudentsService = new StudentsService({
        dbClient: client,
        logger: this.logger,
      });

      const passwordHash = await bcrypt.hash(password, this.saltRounds);
      const user = await txUsersService.createUser({
        name,
        surname,
        email,
        passwordHash,
        roleName: 'student',
      });

      const student = await txStudentsService.addStudent(
        `${name} ${surname}`,
        age,
        group,
        user.id
      );

      await client.query('COMMIT');

      const token = this.generateToken(user, student.id);
      if (this.logger?.info) {
        this.logger.info(
          `Student registered: user ${user.id}, student ${student.id}`
        );
      }
      return { token, user: this.toPublicUser(user, student.id) };
    } catch (error) {
      await client.query('ROLLBACK');
      if (error.code === '23505') {
        if (this.logger?.warn) {
          this.logger.warn(`Registration conflict for email: ${email}`);
        }
        const err = new Error('User with this email already exists');
        err.status = 409;
        throw err;
      }
      if (this.logger?.error) {
        this.logger.error('Failed to register student:', error.message);
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async login(email, password) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      if (this.logger?.warn) {
        this.logger.warn(`Login failed for email: ${email}`);
      }
      const error = new Error('Invalid credentials');
      error.status = 401;
      throw error;
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      if (this.logger?.warn) {
        this.logger.warn(`Login failed for email: ${email}`);
      }
      const error = new Error('Invalid credentials');
      error.status = 401;
      throw error;
    }

    let studentId = null;
    if (user.role === 'student') {
      const student = await this.studentsService.findByUserId(user.id);
      studentId = student?.id || null;
    }

    const token = this.generateToken(user, studentId);
    if (this.logger?.info) {
      this.logger.info(`User logged in: ${user.id}`);
    }
    return { token, user: this.toPublicUser(user, studentId) };
  }
}

module.exports = AuthService;

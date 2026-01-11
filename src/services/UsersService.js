const { randomUUID } = require('crypto');
const BaseService = require('./BaseService');

class UsersService {
  constructor(options = {}) {
    const { dbClient, logger } = options;
    this.db = dbClient || new BaseService({ dbClient }).db;
    this.logger = logger || console;
  }

  mapUser(row) {
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      surname: row.surname,
      email: row.email,
      passwordHash: row.password_hash,
      roleId: row.role_id,
      role: row.role_name,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async getRoleIdByName(roleName) {
    const { rows } = await this.db.query(
      'select id from roles where name = $1',
      [roleName]
    );
    const role = rows[0];
    if (!role) {
      if (this.logger?.warn) {
        this.logger.warn(`Role "${roleName}" not found`);
      }
      const error = new Error(`Role "${roleName}" not found`);
      error.status = 400;
      throw error;
    }
    if (this.logger?.debug) {
      this.logger.debug(`Resolved role id for "${roleName}"`);
    }
    return role.id;
  }

  async findByEmail(email) {
    if (this.logger?.debug) {
      this.logger.debug(`Looking up user by email: ${email}`);
    }
    const { rows } = await this.db.query(
      `select u.id, u.name, u.surname, u.email, u.password_hash, u.role_id, u.created_at, u.updated_at,
              r.name as role_name
       from users u
       join roles r on r.id = u.role_id
       where u.email = $1`,
      [email]
    );
    return this.mapUser(rows[0]);
  }

  async findById(id) {
    if (this.logger?.debug) {
      this.logger.debug(`Looking up user by id: ${id}`);
    }
    const { rows } = await this.db.query(
      `select u.id, u.name, u.surname, u.email, u.password_hash, u.role_id, u.created_at, u.updated_at,
              r.name as role_name
       from users u
       join roles r on r.id = u.role_id
       where u.id = $1`,
      [id]
    );
    return this.mapUser(rows[0]);
  }

  async createUser({ name, surname, email, passwordHash, roleName }) {
    const roleId = await this.getRoleIdByName(roleName);
    const id = randomUUID();
    const { rows } = await this.db.query(
      `insert into users (id, name, surname, email, password_hash, role_id)
       values ($1, $2, $3, $4, $5, $6)
       returning id`,
      [id, name, surname, email, passwordHash, roleId]
    );
    const createdId = rows[0]?.id;
    const user = await this.findById(createdId);
    if (this.logger?.info) {
      this.logger.info(`User created: ${createdId} (${email})`);
    }
    return user;
  }
}

module.exports = UsersService;

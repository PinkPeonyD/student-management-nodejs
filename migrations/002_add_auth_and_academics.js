exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('roles', {
    id: 'id',
    name: { type: 'text', notNull: true, unique: true },
    description: { type: 'text' },
  });

  pgm.createTable('users', {
    id: { type: 'uuid', primaryKey: true },
    name: { type: 'text', notNull: true },
    surname: { type: 'text', notNull: true },
    email: { type: 'text', notNull: true, unique: true },
    password_hash: { type: 'text', notNull: true },
    role_id: {
      type: 'integer',
      notNull: true,
      references: 'roles',
      onDelete: 'RESTRICT',
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });
  pgm.createIndex('users', 'email');
  pgm.createIndex('users', 'role_id');

  pgm.createTable('subjects', {
    id: 'id',
    subject_name: { type: 'text', notNull: true, unique: true },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.addColumn('students', {
    user_id: {
      type: 'uuid',
      references: 'users',
      onDelete: 'CASCADE',
      unique: true,
    },
  });
  pgm.createIndex('students', 'user_id');

  pgm.createTable('grades', {
    id: 'id',
    student_id: {
      type: 'integer',
      notNull: true,
      references: 'students',
      onDelete: 'CASCADE',
    },
    subject_id: {
      type: 'integer',
      notNull: true,
      references: 'subjects',
      onDelete: 'CASCADE',
    },
    teacher_id: {
      type: 'uuid',
      references: 'users',
      onDelete: 'SET NULL',
    },
    grade: {
      type: 'integer',
      notNull: true,
      check: 'grade >= 0 AND grade <= 100',
    },
    evaluated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });
  pgm.createIndex('grades', ['student_id', 'subject_id']);

  // seed default roles
  pgm.sql(`
    insert into roles (name, description) values
      ('admin', 'Full access'),
      ('teacher', 'Can manage grades and subjects'),
      ('student', 'Limited student access')
    on conflict (name) do nothing
  `);

  pgm.sql(`
    insert into users (id, name, surname, email, password_hash, role_id)
    values
      ('8ae954b4-58a7-4fdd-839f-7b320d5d8988', 'Admin', 'User', 'admin@example.com', '$2b$10$78yOqmFmGyn7wJ8I00foae4dKJC4fxoUDON8S3nU8XxUYdzFs056q', (select id from roles where name = 'admin')),
      ('6a2b87cd-033a-4589-bca9-9cb392b2eb0b', 'Teacher', 'User', 'teacher@example.com', '$2b$10$K42yRnefEadCpSwA6mU4LutymieboL08CE/xUPA24jKsUOf3yqLne', (select id from roles where name = 'teacher'))
    on conflict (email) do nothing
  `);
};

exports.down = (pgm) => {
  pgm.dropTable('grades');
  pgm.dropIndex('students', 'user_id', { ifExists: true });
  pgm.dropColumn('students', 'user_id', { ifExists: true });
  pgm.dropTable('subjects');
  pgm.dropTable('users');
  pgm.dropTable('roles');
};

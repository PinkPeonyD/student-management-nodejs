exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('students', {
    id: 'id',
    name: { type: 'text', notNull: true },
    age: { type: 'integer', notNull: true, check: 'age > 0' },
    group_name: { type: 'text', notNull: true },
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

  pgm.createIndex('students', 'group_name');
  pgm.createIndex('students', 'age');
};

exports.down = (pgm) => {
  pgm.dropTable('students');
};

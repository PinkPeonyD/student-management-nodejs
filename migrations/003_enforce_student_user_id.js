exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    do $$
    begin
      if exists (select 1 from students where user_id is null) then
        raise exception 'students.user_id has NULL values; backfill or remove them before applying NOT NULL';
      end if;
    end
    $$;
  `);

  pgm.alterColumn('students', 'user_id', {
    notNull: true,
  });
};

exports.down = (pgm) => {
  pgm.alterColumn('students', 'user_id', {
    notNull: false,
  });
};

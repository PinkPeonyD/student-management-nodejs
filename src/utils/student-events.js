function attachStudentEvents(service, logger = console, options = {}) {
  const { prefix = '' } = options;
  const label = (name) => `${prefix}${name}`;

  service.on('student:added', (student) =>
    logger.log(label('student:added'), student)
  );
  service.on('student:updated', (student) =>
    logger.log(label('student:updated'), student)
  );
  service.on('student:removed', (student) =>
    logger.log(label('student:removed'), student)
  );
  service.on('student:replaced', (students) =>
    logger.log(label('student:replaced'), { count: students.length })
  );
  service.on('student:retrieved', ({ id, student }) =>
    logger.log(label('student:retrieved'), { id, found: Boolean(student) })
  );
  service.on('student:group', ({ group, students }) =>
    logger.log(label('student:group'), { group, count: students.length })
  );
  service.on('student:list', (list) =>
    logger.log(label('student:list'), { count: list.length })
  );
  service.on('student:average', (avg) =>
    logger.log(label('student:average'), avg)
  );
  service.on('student:error', (error) =>
    logger.error(label('student:error'), error.message)
  );
}

module.exports = attachStudentEvents;

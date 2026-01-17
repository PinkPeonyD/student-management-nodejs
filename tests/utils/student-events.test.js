const { EventEmitter } = require('events');
const attachStudentEvents = require('../../src/utils/student-events');

describe('attachStudentEvents', () => {
  it('logs student events with prefixes', () => {
    const service = new EventEmitter();
    const logger = {
      log: jest.fn(),
      error: jest.fn(),
    };

    attachStudentEvents(service, logger, { prefix: '[students] ' });

    service.emit('student:added', { id: 1 });
    service.emit('student:replaced', [{ id: 1 }, { id: 2 }]);
    service.emit('student:group', { group: '1', students: [{}, {}] });
    service.emit('student:error', new Error('boom'));

    expect(logger.log).toHaveBeenCalledWith('[students] student:added', {
      id: 1,
    });
    expect(logger.log).toHaveBeenCalledWith('[students] student:replaced', {
      count: 2,
    });
    expect(logger.log).toHaveBeenCalledWith('[students] student:group', {
      group: '1',
      count: 2,
    });
    expect(logger.error).toHaveBeenCalledWith(
      '[students] student:error',
      'boom'
    );
  });
});

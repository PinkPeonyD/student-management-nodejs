const StudentsService = require('./services/StudentsService');
const BackupManager = require('./backup-manager');
const BackupReporter = require('./backup-reporter');
const Logger = require('./utils/Logger');
const attachStudentEvents = require('./utils/student-events');
const attachBackupEvents = require('./utils/backup-events');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

// CLI args
const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const quiet = args.includes('--quiet');
const reportBackups = args.includes('--report-backups');

const logger = new Logger(verbose, quiet);

const BACKUP_DIR = path.join(__dirname, '..', 'backups');

async function main() {
  const service = new StudentsService({ logger });
  const backupManager = new BackupManager(() => service.getAllStudents(), {
    backupDir: BACKUP_DIR,
    logger,
  });
  const reporter = new BackupReporter({ backupDir: BACKUP_DIR, logger });

  attachStudentEvents(service, logger);
  attachBackupEvents(backupManager, logger);

  try {
    await backupManager.start();

    logger.log('Current students:', await service.getAllStudents());

    logger.log('\nAdding a demo student');
    const demoUserId = '8ae954b4-58a7-4fdd-839f-7b320d5d8988';
    const newStudent = await service.addStudent(
      'Alice Brown',
      21,
      '3',
      demoUserId
    );
    logger.log('Added student:', newStudent);

    logger.log('\nGetting student by ID');
    const foundStudent = await service.getStudentById(newStudent.id);
    logger.log('Found student:', foundStudent);

    logger.log('\nGetting students by group');
    const group3Students = await service.getStudentsByGroup('3');
    logger.log('Students in group 3:', group3Students);

    logger.log('\nCalculating average age');
    const avgAge = await service.calculateAverageAge();
    logger.log('Average age of all students:', avgAge);

    logger.log('\nRemoving the demo student');
    await service.removeStudent(newStudent.id);
    logger.log('Remaining students:', await service.getAllStudents());
  } finally {
    backupManager.stop();
    if (reportBackups) {
      await reporter.report();
    }
  }
}

main().catch((error) => {
  logger.log('Unexpected error:', error.message);
  process.exitCode = 1;
});

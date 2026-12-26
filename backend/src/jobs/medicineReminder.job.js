const cron = require('node-cron');
const patientRepository = require('../modules/patients/patient.repository');
const notificationService = require('../modules/notifications/notification.service');
const logger = require('../config/logger');

/**
 * Runs every minute, checks every active patient reminder, and fires a
 * notification if the current HH:MM matches one of the reminder's scheduled times.
 *
 * NOTE at scale: for a very large patient base, querying ALL patients with
 * active reminders every minute is expensive. See scaling note below.
 */
const checkAndSendReminders = async () => {
  const now = new Date();
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;

  try {
    const patients = await patientRepository.getActiveReminders();

    for (const patient of patients) {
      for (const reminder of patient.medicineReminders) {
        if (!reminder.isActive) continue;
        if (reminder.endDate && new Date(reminder.endDate) < now) continue;
        if (reminder.startDate && new Date(reminder.startDate) > now) continue;

        if (reminder.times.includes(currentTime)) {
          await notificationService.notify(patient._id, {
            type: 'medicine_reminder',
            title: 'Medicine Reminder',
            message: `Time to take your medicine: ${reminder.medicineName} (${reminder.dosage})`,
            deliveryChannels: ['in_app', 'push'],
          });
        }
      }
    }
  } catch (err) {
    logger.error(`Medicine reminder job failed: ${err.message}`);
  }
};

const startMedicineReminderJob = () => {
  // Every minute
  cron.schedule('* * * * *', checkAndSendReminders);
  logger.info('✅ Medicine reminder cron job scheduled');
};

module.exports = { startMedicineReminderJob, checkAndSendReminders };

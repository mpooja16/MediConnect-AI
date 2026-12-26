const DAY_MAP = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/**
 * Converts "HH:MM" string to minutes-since-midnight for easy arithmetic.
 */
const timeToMinutes = (time) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

const minutesToTime = (mins) => {
  const h = Math.floor(mins / 60).toString().padStart(2, '0');
  const m = (mins % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
};

/**
 * Generates all theoretically bookable slots for a doctor on a given date,
 * based on their recurring workingHours for that day of week.
 * Does NOT yet exclude already-booked slots — that's the caller's job
 * (kept separate so this function stays pure/testable).
 */
const generateSlotsForDate = (workingHours, date) => {
  const dayOfWeek = DAY_MAP[new Date(date).getDay()];
  const daySchedule = workingHours.filter((wh) => wh.day === dayOfWeek);

  if (daySchedule.length === 0) return [];

  const slots = [];
  for (const schedule of daySchedule) {
    const startMins = timeToMinutes(schedule.startTime);
    const endMins = timeToMinutes(schedule.endTime);
    const duration = schedule.slotDurationMinutes || 30;

    for (let t = startMins; t + duration <= endMins; t += duration) {
      slots.push({
        startTime: minutesToTime(t),
        endTime: minutesToTime(t + duration),
      });
    }
  }
  return slots;
};

/**
 * Excludes slots that overlap an existing booked appointment or a blocked date.
 */
const filterAvailableSlots = (allSlots, bookedAppointments, isDateBlocked) => {
  if (isDateBlocked) return [];

  const bookedTimes = new Set(bookedAppointments.map((a) => a.startTime));
  return allSlots.filter((slot) => !bookedTimes.has(slot.startTime));
};

/**
 * Excludes past time slots if the requested date is today.
 */
const filterPastSlots = (slots, date) => {
  const today = new Date();
  const requestedDate = new Date(date);
  const isToday = today.toDateString() === requestedDate.toDateString();

  if (!isToday) return slots;

  const nowMins = today.getHours() * 60 + today.getMinutes();
  // Add a 30-min buffer — patients shouldn't book a slot starting in 2 minutes
  const BUFFER_MINS = 30;
  return slots.filter((slot) => timeToMinutes(slot.startTime) > nowMins + BUFFER_MINS);
};

module.exports = { generateSlotsForDate, filterAvailableSlots, filterPastSlots, timeToMinutes };

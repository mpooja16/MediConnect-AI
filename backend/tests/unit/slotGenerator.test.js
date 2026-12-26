const {
  generateSlotsForDate,
  filterAvailableSlots,
  filterPastSlots,
} = require('../../src/modules/appointments/slotGenerator.service');

describe('slotGenerator.service', () => {
  describe('generateSlotsForDate', () => {
    it('generates correctly-spaced slots for a single working-hours block', () => {
      const workingHours = [
        { day: 'mon', startTime: '09:00', endTime: '11:00', slotDurationMinutes: 30 },
      ];
      // Monday, Jan 6 2025
      const slots = generateSlotsForDate(workingHours, '2025-01-06');

      expect(slots).toEqual([
        { startTime: '09:00', endTime: '09:30' },
        { startTime: '09:30', endTime: '10:00' },
        { startTime: '10:00', endTime: '10:30' },
        { startTime: '10:30', endTime: '11:00' },
      ]);
    });

    it('returns an empty array when the doctor has no working hours on that day of week', () => {
      const workingHours = [{ day: 'tue', startTime: '09:00', endTime: '17:00' }];
      // Jan 6 2025 is a Monday, no 'mon' schedule provided
      const slots = generateSlotsForDate(workingHours, '2025-01-06');
      expect(slots).toEqual([]);
    });

    it('does not generate a trailing partial slot if the window does not evenly divide by slot duration', () => {
      const workingHours = [
        { day: 'mon', startTime: '09:00', endTime: '10:15', slotDurationMinutes: 30 },
      ];
      const slots = generateSlotsForDate(workingHours, '2025-01-06');
      // 09:00-09:30, 09:30-10:00 fit. A 10:00-10:30 slot would run past 10:15 — must be excluded.
      expect(slots).toEqual([
        { startTime: '09:00', endTime: '09:30' },
        { startTime: '09:30', endTime: '10:00' },
      ]);
    });

    it('handles multiple non-contiguous working-hours blocks on the same day (e.g., morning + evening shift)', () => {
      const workingHours = [
        { day: 'mon', startTime: '09:00', endTime: '10:00', slotDurationMinutes: 30 },
        { day: 'mon', startTime: '15:00', endTime: '16:00', slotDurationMinutes: 30 },
      ];
      const slots = generateSlotsForDate(workingHours, '2025-01-06');
      expect(slots).toHaveLength(4);
      expect(slots.map((s) => s.startTime)).toEqual(['09:00', '09:30', '15:00', '15:30']);
    });
  });

  describe('filterAvailableSlots', () => {
    const allSlots = [
      { startTime: '09:00', endTime: '09:30' },
      { startTime: '09:30', endTime: '10:00' },
      { startTime: '10:00', endTime: '10:30' },
    ];

    it('excludes slots that are already booked', () => {
      const bookedAppointments = [{ startTime: '09:30' }];
      const result = filterAvailableSlots(allSlots, bookedAppointments, false);
      expect(result.map((s) => s.startTime)).toEqual(['09:00', '10:00']);
    });

    it('returns an empty array entirely when the date is blocked, regardless of bookings', () => {
      const result = filterAvailableSlots(allSlots, [], true);
      expect(result).toEqual([]);
    });

    it('returns all slots unchanged when nothing is booked and date is not blocked', () => {
      const result = filterAvailableSlots(allSlots, [], false);
      expect(result).toEqual(allSlots);
    });
  });

  describe('filterPastSlots', () => {
    it('does not filter any slots for a future date', () => {
      const slots = [{ startTime: '09:00', endTime: '09:30' }];
      const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      expect(filterPastSlots(slots, futureDate)).toEqual(slots);
    });

    it('filters out slots within the 30-minute buffer window for today', () => {
      const now = new Date();
      const nearFutureTime = new Date(now.getTime() + 10 * 60 * 1000); // 10 min from now
      const nearFutureStr = `${nearFutureTime.getHours().toString().padStart(2, '0')}:${nearFutureTime
        .getMinutes()
        .toString()
        .padStart(2, '0')}`;

      const slots = [{ startTime: nearFutureStr, endTime: '23:59' }];
      const result = filterPastSlots(slots, now.toISOString());

      // 10 minutes from now is within the 30-min buffer — must be filtered out
      expect(result).toEqual([]);
    });
  });
});
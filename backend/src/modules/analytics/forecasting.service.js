const Appointment = require('../appointments/appointment.model');

class ForecastingService {
  /**
   * Simple moving-average + day-of-week seasonality forecast — deliberately
   * NOT a complex ML model. For operational hospital planning at this
   * scale, a transparent, explainable statistical method that an admin can
   * sanity-check is preferable to a black-box model whose errors are harder
   * to reason about or catch.
   */
  async forecastNextWeekVolume(departmentId = null) {
    const lookbackWeeks = 8;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - lookbackWeeks * 7);

    const query = { appointmentDate: { $gte: startDate }, status: { $ne: 'cancelled' } };
    if (departmentId) query.department = departmentId;

    const historicalAppointments = await Appointment.find(query).select('appointmentDate');

    // Group historical volume by day-of-week to capture weekly seasonality
    // (e.g., Mondays are consistently busier than Saturdays)
    const volumeByDayOfWeek = Array(7).fill(0);
    const weekCountByDayOfWeek = Array(7).fill(0);

    const seenDates = new Set();
    historicalAppointments.forEach((appt) => {
      const dateKey = appt.appointmentDate.toISOString().split('T')[0];
      const dayOfWeek = appt.appointmentDate.getDay();
      volumeByDayOfWeek[dayOfWeek]++;
      seenDates.add(`${dayOfWeek}-${dateKey}`);
    });

    seenDates.forEach((key) => {
      const dayOfWeek = parseInt(key.split('-')[0], 10);
      weekCountByDayOfWeek[dayOfWeek]++;
    });

    // Forecast = average historical volume for each day-of-week, projected
    // onto next week's actual calendar dates
    const forecast = [];
    for (let i = 0; i < 7; i++) {
      const forecastDate = new Date();
      forecastDate.setDate(forecastDate.getDate() + (7 - forecastDate.getDay()) + i);
      const dayOfWeek = forecastDate.getDay();

      const avgVolume = weekCountByDayOfWeek[dayOfWeek] > 0
        ? Math.round(volumeByDayOfWeek[dayOfWeek] / weekCountByDayOfWeek[dayOfWeek])
        : 0;

      forecast.push({
        date: forecastDate.toISOString().split('T')[0],
        dayOfWeek: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayOfWeek],
        forecastedVolume: avgVolume,
        basedOnWeeksOfData: weekCountByDayOfWeek[dayOfWeek],
      });
    }

    return {
      forecast,
      methodology: 'day-of-week historical average', // always disclosed, never hidden
      lookbackWeeks,
      generatedAt: new Date(),
    };
  }
}

module.exports = new ForecastingService();
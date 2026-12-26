const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/modules/users/user.model');
const Doctor = require('../../src/modules/doctors/doctor.model');
const Department = require('../../src/modules/departments/department.model');

describe('POST /api/v1/appointments — double-booking prevention', () => {
  let patientToken1, patientToken2, doctorId, departmentId;

  beforeEach(async () => {
    const department = await Department.create({ name: 'Cardiology' });
    departmentId = department._id;

    const doctor = await Doctor.create({
      name: 'Dr. Test',
      email: 'doctor@test.com',
      password: 'Password123!',
      phone: '+911234567890',
      specialization: 'Cardiology',
      licenseNumber: 'LIC123',
      department: departmentId,
      consultationFee: 500,
      isVerified: true,
      workingHours: [{ day: getDayName(getTomorrow()), startTime: '09:00', endTime: '17:00', slotDurationMinutes: 30 }],
    });
    doctorId = doctor._id;

    // Two separate patients attempting to book the SAME slot
    const registerPatient = async (email) => {
      const res = await request(app).post('/api/v1/auth/register').send({
        name: 'Test Patient',
        email,
        password: 'Password123!',
        phone: '+911234567891',
        role: 'patient',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        emergencyContact: { name: 'Contact', relationship: 'Friend', phone: '+911234567892' },
      });
      return res.body.data.accessToken;
    };

    patientToken1 = await registerPatient('patient1@test.com');
    patientToken2 = await registerPatient('patient2@test.com');
  });

  it('allows only ONE of two simultaneous booking requests for the same doctor/date/time to succeed', async () => {
    const bookingPayload = {
      doctorId: String(doctorId),
      departmentId: String(departmentId),
      appointmentDate: getTomorrow().toISOString(),
      startTime: '09:00',
      endTime: '09:30',
      reasonForVisit: 'Routine checkup',
    };

    // Fire both requests concurrently — this is the actual race condition scenario
    const [response1, response2] = await Promise.all([
      request(app)
        .post('/api/v1/appointments')
        .set('Authorization', `Bearer ${patientToken1}`)
        .send(bookingPayload),
      request(app)
        .post('/api/v1/appointments')
        .set('Authorization', `Bearer ${patientToken2}`)
        .send(bookingPayload),
    ]);

    const statuses = [response1.status, response2.status].sort();
    // Exactly one should succeed (201) and one should be rejected (409)
    expect(statuses).toEqual([201, 409]);

    const failedResponse = response1.status === 409 ? response1 : response2;
    expect(failedResponse.body.message).toMatch(/no longer available|just booked/i);
  });
});

function getTomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getDayName(date) {
  return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][date.getDay()];
}
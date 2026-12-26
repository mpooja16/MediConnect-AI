const request = require('supertest');
const app = require('../../src/app');
const Doctor = require('../../src/modules/doctors/doctor.model');
const Department = require('../../src/modules/departments/department.model');

describe('GET /api/v1/emr/patient/:patientId — circle-of-care access control', () => {
  it('FORBIDS a doctor from viewing a patient they have never treated', async () => {
    const department = await Department.create({ name: 'General' });

    // Doctor A — will attempt unauthorized access
    const doctorARegister = await request(app).post('/api/v1/auth/register').send({
      name: 'Dr. A', email: 'doctorA@test.com', password: 'Password123!', phone: '+911111111111',
      role: 'doctor', specialization: 'General', licenseNumber: 'LICA', department: String(department._id), consultationFee: 300,
    });
    const doctorAToken = doctorARegister.body.data.accessToken;

    // Patient — never has any appointment/EMR with Doctor A
    const patientRegister = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Patient', email: 'patient@test.com', password: 'Password123!', phone: '+911111111112',
      role: 'patient', dateOfBirth: '1990-01-01', gender: 'female',
      emergencyContact: { name: 'C', relationship: 'Friend', phone: '+911111111113' },
    });
    const patientId = patientRegister.body.data.user._id;

    const response = await request(app)
      .get(`/api/v1/emr/patient/${patientId}`)
      .set('Authorization', `Bearer ${doctorAToken}`);

    expect(response.status).toBe(403);
    expect(response.body.errorCode).toBe('NO_TREATMENT_RELATIONSHIP');
  });

  it('FORBIDS a patient from viewing another patient\'s medical history by guessing their ID', async () => {
    const patient1 = await request(app).post('/api/v1/auth/register').send({
      name: 'Patient One', email: 'p1@test.com', password: 'Password123!', phone: '+911111111114',
      role: 'patient', dateOfBirth: '1990-01-01', gender: 'male',
      emergencyContact: { name: 'C', relationship: 'Friend', phone: '+911111111115' },
    });
    const patient2 = await request(app).post('/api/v1/auth/register').send({
      name: 'Patient Two', email: 'p2@test.com', password: 'Password123!', phone: '+911111111116',
      role: 'patient', dateOfBirth: '1990-01-01', gender: 'female',
      emergencyContact: { name: 'C', relationship: 'Friend', phone: '+911111111117' },
    });

    const patient1Token = patient1.body.data.accessToken;
    const patient2Id = patient2.body.data.user._id;

    // Patient 1 attempts to view Patient 2's history via /emr/patient/:patientId
    const response = await request(app)
      .get(`/api/v1/emr/patient/${patient2Id}`)
      .set('Authorization', `Bearer ${patient1Token}`);

    expect(response.status).toBe(403);
    expect(response.body.errorCode).toBe('FORBIDDEN');
  });
});
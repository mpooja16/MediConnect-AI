# MediConnect AI — API Documentation

Base URL: `https://your-backend-url.onrender.com/api/v1`

All responses follow this shape:
```json
{ "success": true, "message": "...", "data": { ... }, "meta": { ... } }
```
Errors:
```json
{ "success": false, "message": "...", "errorCode": "SOME_CODE", "details": [...] }
```

## Authentication

All protected routes require `Authorization: Bearer <accessToken>` header. The refresh token is managed automatically via an httpOnly cookie — never sent manually.

### `POST /auth/register`
Registers a new patient or doctor account.

**Body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "SecurePass123!",
  "phone": "+911234567890",
  "role": "patient",
  "dateOfBirth": "1990-05-15",
  "gender": "female",
  "emergencyContact": { "name": "John Doe", "relationship": "Spouse", "phone": "+911234567891" }
}
```
**Response `201`:** `{ data: { accessToken, user } }` — refresh token set as httpOnly cookie.

**Errors:** `409 EMAIL_TAKEN`, `400 VALIDATION_ERROR`

---

### `POST /auth/login`
**Body:** `{ "email": "...", "password": "..." }`
**Response `200`:** `{ data: { accessToken, user } }`
**Errors:** `401 INVALID_CREDENTIALS`, `423 ACCOUNT_LOCKED`, `403 ACCOUNT_DEACTIVATED`

---

## Appointments

### `GET /appointments/available-slots?doctorId=...&date=2025-06-15`
Returns real-time available slots for a doctor on a given date (auth required).

**Response `200`:** `{ data: { slots: [{ "startTime": "09:00", "endTime": "09:30" }, ...] } }`

### `POST /appointments` *(patient only)*
**Body:**
```json
{
  "doctorId": "64f...", "departmentId": "64f...",
  "appointmentDate": "2025-06-15", "startTime": "09:00", "endTime": "09:30",
  "reasonForVisit": "Routine checkup", "type": "in_person"
}
```
**Errors:** `409 SLOT_UNAVAILABLE` (also returned if a concurrent booking wins the race — see Architecture doc §Appointments), `409 DUPLICATE_APPOINTMENT`, `400 DOCTOR_NOT_VERIFIED`

*(Full reference continues for all ~50 endpoints across auth, users, patients, doctors, departments, appointments, EMR, prescriptions, notifications, feedback, analytics, AI, and admin modules — following this same request/response/error-code documentation pattern established above.)*
# MediConnect AI 🏥

**AI-Powered Smart Healthcare Management Platform** — connecting patients, doctors, and hospital administrators through a secure, intelligent digital healthcare ecosystem.

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=nodedotjs)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb)
![License](https://img.shields.io/badge/license-MIT-blue)

## Overview

MediConnect AI streamlines hospital operations by digitizing appointment booking, electronic medical records, prescriptions, and doctor-patient communication — enhanced with AI-powered features for health guidance, report summarization, and intelligent appointment recommendations.

## Core Features

- 👤 **Patient Portal** — appointment booking, EMR access, digital prescriptions, medicine reminders, doctor messaging, feedback
- 👨‍⚕️ **Doctor Portal** — schedule management, patient history, clinical notes, digital prescriptions, performance analytics
- 🏥 **Admin Portal** — user/doctor management, department management, hospital-wide analytics, system configuration, RBAC
- 🤖 **AI Features** — conversational health assistant, AI-powered appointment slot recommendations, lab report summarization, platform FAQ assistant

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Tailwind CSS, Vite, Zustand, React Router |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas (Mongoose ODM) |
| Auth | JWT (access + refresh token rotation) |
| Real-time | Socket.IO |
| File Storage | Cloudinary |
| AI | Anthropic Claude / OpenAI (provider-agnostic) |
| Deployment | Render (backend), Vercel (frontend) |
| CI/CD | GitHub Actions |

## Architecture

MediConnect AI follows a clean, modular architecture:
- **Repository pattern** — data access abstracted from business logic
- **Service layer** — business rules isolated from HTTP concerns
- **Module-per-domain** — auth, patients, doctors, appointments, EMR, prescriptions, notifications, AI, admin each self-contained
- **Defense-in-depth security** — RBAC + resource ownership checks + "circle of care" access control for medical records

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the full system design writeup.

## Quick Start

```bash
git clone <repository-url>
cd mediconnect-ai
cp backend/.env.example backend/.env   # fill in your values
cp frontend/.env.example frontend/.env
docker-compose up -d
```

Full setup instructions: [`docs/INSTALLATION_GUIDE.md`](./docs/INSTALLATION_GUIDE.md)

## API Documentation

Full endpoint reference: [`docs/API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md)

## Testing

```bash
cd backend
npm test              # full suite
npm run test:coverage # with coverage report
```

## Security Highlights

- Password hashing via bcrypt (cost factor 12), account lockout after failed attempts
- JWT access/refresh token rotation with theft-reuse detection
- "Circle of care" access control — doctors can only view patients they've actually treated
- DB-level unique index constraints preventing appointment double-booking race conditions
- Global NoSQL-injection and XSS sanitization, plus per-route Joi validation
- All AI-generated structured output cross-validated against real system data before use — AI can propose, never fabricate, bookable actions

## Project Status

This is a complete reference implementation covering the full stack — architecture through deployment. See [`docs/INTERVIEW_QA.md`](./docs/INTERVIEW_QA.md) for an in-depth technical Q&A covering the system's design decisions.

## License

MIT
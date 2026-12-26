# MediConnect AI — Technical Interview Q&A

This document consolidates the architecture-level questions most likely to come up when discussing this project, organized by theme. (Module-specific Q&A is embedded throughout the build parts above — this is the cross-cutting, whole-system view.)

## System Design

**Q: Walk me through the request lifecycle for booking an appointment, end to end.**
A: Browser → React `BookAppointment` page calls `appointmentApi.book()` → Axios instance attaches the current access token (Part 12) → request hits Express, passes through `helmet`/`cors`/body-parsing/sanitization middleware (Part 11) → the general rate limiter → `appointment.routes.js`'s `protect` (JWT verification, Part 4) → `authorize('patient')` (Part 4) → Joi validation (`bookAppointmentSchema`, Part 6) → `appointmentController.bookAppointment` → `appointmentService.bookAppointment` re-verifies slot availability server-side, checks duplicate-booking business rule, attempts the DB insert relying on the partial unique index as the final race-condition safety net (Part 6) → on success, fires an async notification (Part 8) → returns the populated appointment document → consistent `{success, data}` response shape (Part 3) flows back to the frontend.

**Q: If you had to scale this to 10x traffic tomorrow, what are the first three things you'd change?**
A: (1) Move the in-memory rate limiter to a Redis-backed store (flagged in Part 5/11) so limits are enforced correctly across horizontally-scaled instances. (2) Move the medicine reminder cron job (Part 6) off of every API instance and onto a single dedicated worker or a distributed job queue, preventing duplicate reminder sends. (3) Introduce pre-aggregated analytics rollups (Part 10) instead of running live aggregation pipelines against the full transactional `appointments` collection on every dashboard load.

**Q: What's the single most safety-critical piece of logic in this entire codebase, and why?**
A: The circle-of-care access control in `emr.service.js`'s `_assertCanAccess` (Part 7) — it's the difference between a functioning healthcare platform and one that trivially leaks any patient's complete medical history to any doctor who simply guesses/enumerates a patient ID. It's also specifically the kind of check that's easy to accidentally weaken during a "simplifying" refactor (someone collapsing it into a simpler role-only check), which is exactly why it has dedicated integration test coverage (Part 13) — this property must never silently regress.

## Trade-offs Made (Discussed Honestly Throughout)

This project deliberately surfaces trade-offs rather than presenting every decision as beyond question:
- SHA-256 prescription integrity hash vs. real PKI digital signatures (Part 7) — chosen for MVP scope, explicitly flagged as insufficient for true external non-repudiation.
- SystemConfig in-process caching (Part 10) — accepted staleness risk for business-rule constants, explicitly rejected for security-critical flags.
- Naive per-minute medicine reminder cron (Part 6) — functionally correct at small scale, explicitly documented scaling ceiling and the fix path.
- Denormalized `averageRating` vs. live-computed `doctorCount` (Parts 2, 10) — different caching decisions for different read-frequency profiles, not a blanket rule.

Being able to articulate *why* a given trade-off was accepted, and *what specifically* would need to change to remove that limitation, is the difference between having built something and having understood it.

## Security Deep-Dive

**Q: Name the three most important defense-in-depth layers in this system and what each protects against independently.**
A: (1) Joi validation (shape/business correctness) + global `mongoSanitize`/`xss-clean` (injection-pattern-agnostic defense) — two different layers catching different failure modes even if one is bypassed. (2) RBAC (`authorize()`) + resource ownership checks (`authorizeOwnerOrRoles`, circle-of-care) — role-level vs. resource-level authorization, both required since neither alone prevents IDOR. (3) Application-layer availability checks + DB-level unique index constraints for appointment booking — UX-layer prevention vs. actual race-condition correctness guarantee.

**Q: If a security review found one real gap in this system as built, what would it likely be?**
A: The login timing side-channel flagged honestly in Part 4 — the current implementation short-circuits before the bcrypt comparison when no user is found for a given email, creating a (subtle, but real) timing difference between "no such user" and "wrong password," which a sufficiently patient attacker could use to enumerate valid emails despite the identical error *message*. The fix (running a dummy bcrypt comparison against a fixed hash even on user-not-found, to normalize response timing) was named explicitly rather than silently left as an unstated gap.yes 
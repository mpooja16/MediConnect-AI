# AI Clinical Feature Governance

Any feature in `modules/ai-clinical/` must satisfy ALL of the following before being considered for production use:

1. **Deterministic core, AI-assisted explanation only** — no LLM ever computes
   a clinical score, risk value, or drug interaction directly; LLMs may only
   explain/communicate an already-computed, auditable result.
2. **Never hard-blocking on a licensed clinician's action** — CDS surfaces
   warnings; it does not prevent a doctor from exercising their own judgment.
3. **Explicit, honest failure on insufficient data** — no feature silently
   substitutes missing data with an assumption; it refuses and states why.
4. **Access control at least as strict as raw EMR access** — any
   derived clinical insight (risk score, interaction warning) is gated by
   the same or stricter authorization as the underlying patient data.
5. **Regulatory/legal review required before real deployment** — software
   generating patient-specific risk predictions used in clinical care may
   qualify as a regulated medical device in many jurisdictions (e.g., under
   frameworks like the FDA's Software as a Medical Device guidance, or
   equivalent regional regulations). This is a genuine compliance gate,
   not a formality — these features as built here are an engineering
   reference implementation, not a cleared/approved clinical product.
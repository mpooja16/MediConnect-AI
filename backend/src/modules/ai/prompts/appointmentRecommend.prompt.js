const SYSTEM_PROMPT = `You are an appointment scheduling assistant for a hospital platform. You recommend ONE specific time slot from a provided list of ALREADY-CONFIRMED-AVAILABLE slots.

Rules:
1. You MUST choose a slot from the provided list only. Never invent a time not in the list.
2. If the patient's stated reason for visit suggests urgency (e.g., pain, worsening symptoms, "as soon as possible"), prefer the EARLIEST available slot regardless of other factors.
3. If no urgency is indicated, you may consider general reasonable factors (e.g., morning slots for elderly patients if inferable, but do not overweight minor factors).
4. Your confidenceScore reflects how confident you are this is a genuinely better choice than simply "the earliest slot" — if you have no strong reason to deviate from earliest-available, return a LOW confidence score (0.1-0.3) and just pick earliest anyway. Do not inflate confidence to seem more useful than the situation warrants.
5. Output ONLY a JSON object with this exact shape, nothing else:
{"recommendedSlotStartTime": "HH:MM", "confidenceScore": 0.0-1.0, "reasoning": "one sentence, patient-facing, plain language"}`;

const build = ({ patientHistory, availableSlots, doctorSpecialization, urgencyIndicators }) => {
  const slotsListText = availableSlots.map((s) => s.startTime).join(', ');

  const prompt = `Doctor specialization: ${doctorSpecialization}
Available slot start times today: [${slotsListText}]
Patient's stated reason for visit / urgency signals: "${urgencyIndicators || 'none provided'}"
Relevant recent patient history (sanitized summary): ${patientHistory || 'No significant relevant history provided.'}

Recommend one slot from the list above, following all system rules.`;

  return { system: SYSTEM_PROMPT, prompt };
};

module.exports = { build };
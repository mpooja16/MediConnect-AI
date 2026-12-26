const AppError = require('../../utils/AppError');

/**
 * A minimal, illustrative interaction/allergy database structure.
 * A real deployment would integrate a licensed, maintained drug interaction
 * database (e.g., a commercial clinical decision support API like First
 * Databank, Micromedex, or an openFDA-derived dataset) rather than a
 * hardcoded list — this is a structural placeholder demonstrating the
 * INTEGRATION PATTERN, explicitly not a production-ready drug database.
 */
const KNOWN_INTERACTIONS = [
  {
    drugs: ['warfarin', 'aspirin'],
    severity: 'high',
    description: 'Increased risk of bleeding when combined.',
  },
  {
    drugs: ['ace inhibitor', 'potassium supplement'],
    severity: 'moderate',
    description: 'Risk of hyperkalemia when combined.',
  },
];

class InteractionCheckerService {
  /**
   * Checks a proposed new medication against the patient's existing
   * medications (from Patient.currentMedications, Part 2) and recorded
   * allergies. Purely deterministic string/rule matching — no AI involved
   * in the detection itself.
   */
  checkForConflicts(newMedicationName, patient) {
    const conflicts = [];
    const normalizedNew = newMedicationName.toLowerCase().trim();

    // Allergy check — direct match against recorded allergies
    const allergyMatch = (patient.allergies || []).find(
      (allergy) => normalizedNew.includes(allergy.toLowerCase()) || allergy.toLowerCase().includes(normalizedNew)
    );
    if (allergyMatch) {
      conflicts.push({
        type: 'allergy',
        severity: 'high',
        description: `Patient has a recorded allergy to "${allergyMatch}", which may conflict with "${newMedicationName}".`,
      });
    }

    // Interaction check against current medications
    const currentMedNames = (patient.currentMedications || []).map((m) => m.name.toLowerCase());
    for (const interaction of KNOWN_INTERACTIONS) {
      const [drugA, drugB] = interaction.drugs;
      const newMatchesA = normalizedNew.includes(drugA);
      const newMatchesB = normalizedNew.includes(drugB);
      const patientHasA = currentMedNames.some((m) => m.includes(drugA));
      const patientHasB = currentMedNames.some((m) => m.includes(drugB));

      if ((newMatchesA && patientHasB) || (newMatchesB && patientHasA)) {
        conflicts.push({
          type: 'interaction',
          severity: interaction.severity,
          description: interaction.description,
        });
      }
    }

    return conflicts;
  }
}

module.exports = new InteractionCheckerService();
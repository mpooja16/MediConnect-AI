const AppError = require('../../utils/AppError');
const riskScoringService = require('./riskScoring.service');
const emrRepository = require('../emr/emr.repository');
const patientRepository = require('../patients/patient.repository');
const aiService = require('../ai/ai.service'); // reuses the provider abstraction from Part 9

class RiskAssessmentService {
  /**
   * Doctor-only, requires an existing treatment relationship — reuses the
   * EXACT same circle-of-care check from Part 7's EMR service, since risk
   * assessment is at least as sensitive as raw EMR access, arguably more so.
   */
  async generateCardiovascularRiskAssessment(requestingDoctorId, patientId) {
    const emrRepo = require('../emr/emr.repository');
    const hasTreated = await emrRepo.findByDoctorForPatient(requestingDoctorId, patientId);
    if (!hasTreated) {
      throw new AppError(
        'You do not have a treatment relationship with this patient',
        403,
        'NO_TREATMENT_RELATIONSHIP'
      );
    }

    const patient = await patientRepository.findById(patientId);
    if (!patient) throw new AppError('Patient not found', 404, 'PATIENT_NOT_FOUND');

    // Pull the most recent recorded vitals from EMR history
    const { records } = await emrRepository.findForPatient(patientId, { limit: 1 });
    const latestVitals = records[0]?.vitals;

    if (!latestVitals?.bloodPressure || !patient.dateOfBirth) {
      throw new AppError(
        'Insufficient structured data to generate a risk assessment. Blood pressure and cholesterol readings are required.',
        400,
        'INSUFFICIENT_DATA'
      );
    }

    const age = this._calculateAge(patient.dateOfBirth);
    const systolicBP = parseInt(latestVitals.bloodPressure.split('/')[0], 10);

    // NOTE: cholesterol isn't in the current EMR vitals schema (Part 2) —
    // flagging this honestly as a real schema gap this feature surfaces;
    // it would need to be added to EMR.vitals or pulled from a lab report
    // field before this feature is genuinely usable end-to-end.
    const cholesterolTotal = latestVitals.cholesterolTotal;
    if (!cholesterolTotal) {
      throw new AppError(
        'Cholesterol data not available in this patient\'s records. Risk assessment requires a recent lipid panel.',
        400,
        'INSUFFICIENT_DATA'
      );
    }

    const riskResult = riskScoringService.calculateCardiovascularRiskIndicator({
      age,
      gender: patient.gender,
      systolicBP,
      cholesterolTotal,
      isSmoker: patient.chronicConditions?.includes('smoker') || false,
      hasDiabetes: patient.chronicConditions?.some((c) => c.toLowerCase().includes('diabetes')) || false,
    });

    // LLM call is purely explanatory, bounded to the deterministic result above
    const explanationPrompt = require('./prompts/riskExplanation.prompt');
    const { system, prompt } = explanationPrompt.build(riskResult);
    let explanation;
    try {
      explanation = await aiService.provider.generateCompletion(prompt, { system, maxTokens: 300 });
    } catch (err) {
      // The NUMERIC result is always usable even if the LLM explanation
      // fails — this is a stricter version of Part 9's "AI is enhancement,
      // not dependency" principle: here the deterministic core is the ENTIRE
      // value; the LLM only adds a nicety on top.
      explanation = null;
    }

    return {
      ...riskResult,
      explanation,
      disclaimer:
        'This is a structured screening indicator based on established risk factors, not a diagnosis. Clinical judgment should always take precedence.',
      generatedAt: new Date(),
    };
  }

  _calculateAge(dateOfBirth) {
    const diff = Date.now() - new Date(dateOfBirth).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  }
}

module.exports = new RiskAssessmentService();
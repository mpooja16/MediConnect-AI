/**
 * Deterministic risk scoring — NOT an LLM call. Implements established,
 * published clinical risk formulas against structured EMR data.
 *
 * These specific formulas (simplified/illustrative versions here) are
 * standard cardiovascular risk estimation approaches published in clinical
 * literature — the implementation must be validated against the actual
 * published formula and reviewed by clinical staff before real use; the
 * version below is structurally illustrative, not a certified implementation.
 */

const AppError = require('../../utils/AppError');

class RiskScoringService {
  /**
   * Simplified cardiovascular risk indicator based on structured factors.
   * Returns a bounded 0-100 risk indicator score, NOT a diagnosis or
   * definitive probability — framed explicitly as a screening flag.
   */
  calculateCardiovascularRiskIndicator({ age, gender, systolicBP, cholesterolTotal, isSmoker, hasDiabetes }) {
    this._validateInputs({ age, systolicBP, cholesterolTotal });

    let score = 0;

    // Age contribution (bucketed, per standard risk-scoring approaches)
    if (age >= 60) score += 25;
    else if (age >= 45) score += 15;
    else if (age >= 30) score += 5;

    // Blood pressure contribution
    if (systolicBP >= 160) score += 25;
    else if (systolicBP >= 140) score += 15;
    else if (systolicBP >= 130) score += 8;

    // Cholesterol contribution
    if (cholesterolTotal >= 280) score += 20;
    else if (cholesterolTotal >= 240) score += 12;
    else if (cholesterolTotal >= 200) score += 5;

    if (isSmoker) score += 15;
    if (hasDiabetes) score += 15;
    if (gender === 'male') score += 5; // established epidemiological risk differential

    const boundedScore = Math.min(100, score);

    return {
      score: boundedScore,
      band: this._scoreToBand(boundedScore),
      contributingFactors: this._describeContributingFactors({ age, systolicBP, cholesterolTotal, isSmoker, hasDiabetes }),
    };
  }

  _scoreToBand(score) {
    if (score >= 60) return 'elevated';
    if (score >= 30) return 'moderate';
    return 'low';
  }

  _describeContributingFactors({ age, systolicBP, cholesterolTotal, isSmoker, hasDiabetes }) {
    const factors = [];
    if (age >= 45) factors.push('age');
    if (systolicBP >= 130) factors.push('blood pressure');
    if (cholesterolTotal >= 200) factors.push('cholesterol level');
    if (isSmoker) factors.push('smoking status');
    if (hasDiabetes) factors.push('diabetes history');
    return factors;
  }

  _validateInputs({ age, systolicBP, cholesterolTotal }) {
    if (age == null || age < 0 || age > 130) {
      throw new AppError('Invalid age for risk calculation', 400, 'INVALID_RISK_INPUT');
    }
    if (systolicBP == null || systolicBP < 60 || systolicBP > 260) {
      throw new AppError('Invalid blood pressure value for risk calculation', 400, 'INVALID_RISK_INPUT');
    }
    if (cholesterolTotal == null || cholesterolTotal < 50 || cholesterolTotal > 500) {
      throw new AppError('Invalid cholesterol value for risk calculation', 400, 'INVALID_RISK_INPUT');
    }
  }
}

module.exports = new RiskScoringService();
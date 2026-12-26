const { ai: aiConfig } = require('../../config/env');
const claudeProvider = require('./providers/claude.provider');
const openaiProvider = require('./providers/openai.provider');
const logger = require('../../config/logger');

const healthAssistantPrompt = require('./prompts/healthAssistant.prompt');
const reportSummaryPrompt = require('./prompts/reportSummary.prompt');
const appointmentRecommendPrompt = require('./prompts/appointmentRecommend.prompt');
const faqAssistantPrompt = require('./prompts/faqAssistant.prompt');

class AIService {
  constructor() {
    this.provider = aiConfig.provider === 'openai' ? openaiProvider : claudeProvider;
  }

  async chatWithHealthAssistant(userMessage, conversationHistory = [], userContext = {}) {
    const { system, prompt } = healthAssistantPrompt.build(userMessage, conversationHistory, userContext);

    try {
      const response = await this.provider.generateCompletion(prompt, {
        system,
        maxTokens: 800,
      });
      return { response, isAiGenerated: true };
    } catch (err) {
      logger.error(`Health assistant AI call failed: ${err.message}`);
      // Non-AI fallback — never leave the user with a hard error in a chat UI
      return {
        response:
          "I'm having trouble connecting right now. For urgent symptoms, please contact your doctor directly or visit the nearest emergency room. You can also browse our doctor directory to book an appointment.",
        isAiGenerated: false,
      };
    }
  }

  async summarizeLabReport(reportText) {
    const { system, prompt } = reportSummaryPrompt.build(reportText);
    // No fallback swallowing here — the caller (emr.service.js, Part 7)
    // already wraps this in try/catch and treats failure as non-fatal
    // to the report upload itself.
    const summary = await this.provider.generateCompletion(prompt, { system, maxTokens: 500 });
    return summary;
  }

  async recommendAppointmentSlot({ patientHistory, availableSlots, doctorSpecialization, urgencyIndicators }) {
    const { system, prompt } = appointmentRecommendPrompt.build({
      patientHistory,
      availableSlots,
      doctorSpecialization,
      urgencyIndicators,
    });

    try {
      const result = await this.provider.generateJSON(prompt, { system, maxTokens: 400 });
      return this._validateRecommendationShape(result, availableSlots);
    } catch (err) {
      logger.error(`Appointment recommendation AI call failed: ${err.message}`);
      // Fallback: recommend the earliest available slot with zero AI confidence —
      // booking must always be possible even if AI enrichment fails entirely.
      return {
        recommendedSlot: availableSlots[0] || null,
        confidenceScore: 0,
        reasoning: 'AI recommendation unavailable — showing earliest available slot.',
        isAiGenerated: false,
      };
    }
  }

  async answerFAQ(question) {
    const { system, prompt } = faqAssistantPrompt.build(question);
    try {
      const response = await this.provider.generateCompletion(prompt, { system, maxTokens: 400 });
      return { response, isAiGenerated: true };
    } catch (err) {
      logger.error(`FAQ assistant AI call failed: ${err.message}`);
      return {
        response:
          "I couldn't process that right now. Please check our Help Center or contact support directly.",
        isAiGenerated: false,
      };
    }
  }

  // ── Defensive validation: never trust AI JSON output blindly, even when parsing succeeds ──
  _validateRecommendationShape(result, availableSlots) {
    const validSlotStartTimes = new Set(availableSlots.map((s) => s.startTime));

    if (
      !result ||
      typeof result.recommendedSlotStartTime !== 'string' ||
      !validSlotStartTimes.has(result.recommendedSlotStartTime) ||
      typeof result.confidenceScore !== 'number' ||
      result.confidenceScore < 0 ||
      result.confidenceScore > 1
    ) {
      throw new Error('AI returned a recommendation shape that failed validation');
    }

    const recommendedSlot = availableSlots.find((s) => s.startTime === result.recommendedSlotStartTime);

    return {
      recommendedSlot,
      confidenceScore: result.confidenceScore,
      reasoning: typeof result.reasoning === 'string' ? result.reasoning.slice(0, 500) : '',
      isAiGenerated: true,
    };
  }
}

module.exports = new AIService();
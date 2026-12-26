jest.mock('../../src/modules/ai/providers/claude.provider');
jest.mock('../../src/modules/ai/providers/openai.provider');

const claudeProvider = require('../../src/modules/ai/providers/claude.provider');
const aiService = require('../../src/modules/ai/ai.service');

describe('aiService.recommendAppointmentSlot — hallucination guard', () => {
  const availableSlots = [
    { startTime: '09:00', endTime: '09:30' },
    { startTime: '14:00', endTime: '14:30' },
  ];

  beforeEach(() => jest.clearAllMocks());

  it('accepts a valid AI recommendation that matches a real available slot', async () => {
    claudeProvider.generateJSON.mockResolvedValue({
      recommendedSlotStartTime: '09:00',
      confidenceScore: 0.7,
      reasoning: 'Earliest available slot given the urgency described.',
    });

    const result = await aiService.recommendAppointmentSlot({
      patientHistory: '',
      availableSlots,
      doctorSpecialization: 'Cardiology',
      urgencyIndicators: 'chest pain',
    });

    expect(result.isAiGenerated).toBe(true);
    expect(result.recommendedSlot).toEqual(availableSlots[0]);
  });

  it('REJECTS and falls back safely when the AI hallucinates a slot time that does not exist in availableSlots', async () => {
    claudeProvider.generateJSON.mockResolvedValue({
      recommendedSlotStartTime: '11:45', // does NOT exist in availableSlots
      confidenceScore: 0.9,
      reasoning: 'This sounds plausible but is fabricated.',
    });

    const result = await aiService.recommendAppointmentSlot({
      patientHistory: '',
      availableSlots,
      doctorSpecialization: 'Cardiology',
      urgencyIndicators: 'chest pain',
    });

    // Must fall back to earliest-slot-zero-confidence, NOT trust the hallucinated time
    expect(result.isAiGenerated).toBe(false);
    expect(result.recommendedSlot).toEqual(availableSlots[0]);
    expect(result.confidenceScore).toBe(0);
  });

  it('REJECTS a confidenceScore outside the valid 0-1 range', async () => {
    claudeProvider.generateJSON.mockResolvedValue({
      recommendedSlotStartTime: '09:00',
      confidenceScore: 1.5, // invalid — outside 0-1
      reasoning: 'Overconfident and out of range.',
    });

    const result = await aiService.recommendAppointmentSlot({
      patientHistory: '',
      availableSlots,
      doctorSpecialization: 'Cardiology',
      urgencyIndicators: '',
    });

    expect(result.isAiGenerated).toBe(false);
  });

  it('falls back gracefully (never throws) when the AI provider call itself fails entirely', async () => {
    claudeProvider.generateJSON.mockRejectedValue(new Error('Provider timeout'));

    const result = await aiService.recommendAppointmentSlot({
      patientHistory: '',
      availableSlots,
      doctorSpecialization: 'Cardiology',
      urgencyIndicators: '',
    });

    expect(result.isAiGenerated).toBe(false);
    expect(result.recommendedSlot).toEqual(availableSlots[0]);
  });
});
const Anthropic = require('@anthropic-ai/sdk');
const { ai } = require('../../../config/env');
const AppError = require('../../../utils/AppError');

const client = new Anthropic({ apiKey: ai.anthropicApiKey });

class ClaudeProvider {
  async generateCompletion(prompt, { maxTokens = 1024, system = null } = {}) {
    try {
      const response = await client.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: maxTokens,
        system: system || undefined,
        messages: [{ role: 'user', content: prompt }],
      });
      return response.content
        .filter((block) => block.type === 'text')
        .map((block) => block.text)
        .join('\n');
    } catch (err) {
      throw new AppError('AI service temporarily unavailable', 503, 'AI_PROVIDER_ERROR');
    }
  }

  async generateJSON(prompt, { maxTokens = 1024, system = null } = {}) {
    const jsonSystem = `${system || ''}\n\nCRITICAL: Respond with ONLY valid JSON. No markdown code fences, no preamble, no explanation text outside the JSON object.`;
    const raw = await this.generateCompletion(prompt, { maxTokens, system: jsonSystem });
    return this._safeParseJSON(raw);
  }

  _safeParseJSON(raw) {
    // Defensive parsing — models occasionally wrap JSON in ```json fences
    // despite instructions not to.
    const cleaned = raw.replace(/```json\n?|```\n?/g, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch (err) {
      throw new AppError('AI returned an unparseable response', 502, 'AI_RESPONSE_PARSE_ERROR');
    }
  }
}

module.exports = new ClaudeProvider();
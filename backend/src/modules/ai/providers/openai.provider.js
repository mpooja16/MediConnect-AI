const OpenAI = require('openai');
const { ai } = require('../../../config/env');
const AppError = require('../../../utils/AppError');

const client = new OpenAI({ apiKey: ai.openaiApiKey });

class OpenAIProvider {
  async generateCompletion(prompt, { maxTokens = 1024, system = null } = {}) {
    try {
      const response = await client.chat.completions.create({
        model: 'gpt-4o',
        max_tokens: maxTokens,
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          { role: 'user', content: prompt },
        ],
      });
      return response.choices[0].message.content;
    } catch (err) {
      throw new AppError('AI service temporarily unavailable', 503, 'AI_PROVIDER_ERROR');
    }
  }

  async generateJSON(prompt, { maxTokens = 1024, system = null } = {}) {
    try {
      const response = await client.chat.completions.create({
        model: 'gpt-4o',
        max_tokens: maxTokens,
        response_format: { type: 'json_object' }, // OpenAI native structured output mode
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          { role: 'user', content: prompt },
        ],
      });
      return JSON.parse(response.choices[0].message.content);
    } catch (err) {
      if (err instanceof SyntaxError) {
        throw new AppError('AI returned an unparseable response', 502, 'AI_RESPONSE_PARSE_ERROR');
      }
      throw new AppError('AI service temporarily unavailable', 503, 'AI_PROVIDER_ERROR');
    }
  }
}

module.exports = new OpenAIProvider();
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@google/genai', () => {
  return {
    GoogleGenAI: class {
      models = {
        generateContent: vi.fn().mockResolvedValue({
          candidates: [
            {
              content: {
                parts: [
                  { text: 'Generated image description' },
                  { inlineData: { mimeType: 'image/png', data: 'fake_base64' } },
                ],
              },
            },
          ],
        }),
      };
    },
  };
});

import { geminiService } from '../services/gemini';

describe('geminiService', () => {
  it('generateImage returns image and text', async () => {
    const result = await geminiService.generateImage('A sunset', {
      aspectRatio: '16:9',
    });
    expect(result.image).toBe('fake_base64');
    expect(result.text).toBe('Generated image description');
  });

  it('editImage sends annotated + original + references', async () => {
    const result = await geminiService.editImage({
      annotatedImage: 'annotated_b64',
      originalImage: 'original_b64',
      referenceImages: ['ref1'],
      prompt: 'Change the sky',
    });
    expect(result.image).toBe('fake_base64');
  });
});

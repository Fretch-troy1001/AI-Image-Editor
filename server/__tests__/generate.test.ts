import { describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { generateRouter } from '../routes/generate';

vi.mock('../services/gemini', () => ({
  geminiService: {
    generateImage: vi.fn().mockResolvedValue({
      image: 'generated_base64',
      text: 'A beautiful sunset',
    }),
  },
}));

const app = express();
app.use(express.json());
app.use('/api', generateRouter);

describe('POST /api/generate', () => {
  it('returns generated image', async () => {
    const res = await request(app)
      .post('/api/generate')
      .send({ prompt: 'A sunset over the ocean' });
    expect(res.status).toBe(200);
    expect(res.body.image).toBe('generated_base64');
  });

  it('rejects missing prompt', async () => {
    const res = await request(app).post('/api/generate').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('prompt');
  });
});

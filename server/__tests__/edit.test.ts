import { describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { editRouter } from '../routes/edit';

vi.mock('../services/gemini', () => ({
  geminiService: {
    editImage: vi.fn().mockResolvedValue({
      image: 'edited_base64',
      text: 'Edited successfully',
    }),
  },
}));

const app = express();
app.use(express.json({ limit: '20mb' }));
app.use('/api', editRouter);

describe('POST /api/edit', () => {
  it('returns edited image', async () => {
    const res = await request(app).post('/api/edit').send({
      annotatedImage: 'annotated_b64',
      originalImage: 'original_b64',
      prompt: 'Make the sky blue',
    });
    expect(res.status).toBe(200);
    expect(res.body.image).toBe('edited_base64');
  });

  it('rejects missing prompt', async () => {
    const res = await request(app)
      .post('/api/edit')
      .send({ annotatedImage: 'b64' });
    expect(res.status).toBe(400);
  });

  it('rejects missing annotatedImage', async () => {
    const res = await request(app)
      .post('/api/edit')
      .send({ prompt: 'change it' });
    expect(res.status).toBe(400);
  });
});

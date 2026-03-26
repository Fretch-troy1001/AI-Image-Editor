import { Router } from 'express';
import { geminiService } from '../services/gemini.js';

export const editRouter = Router();

editRouter.post('/edit', async (req, res) => {
  try {
    const { annotatedImage, originalImage, referenceImages, prompt, aspectRatio, imageSize } =
      req.body;

    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'prompt is required' });
      return;
    }
    if (!annotatedImage || typeof annotatedImage !== 'string') {
      res.status(400).json({ error: 'annotatedImage is required' });
      return;
    }

    const result = await geminiService.editImage({
      annotatedImage,
      originalImage,
      referenceImages,
      prompt,
      aspectRatio,
      imageSize,
    });

    res.json(result);
  } catch (error: any) {
    console.error('Edit error:', error.message);
    res.status(500).json({ error: error.message || 'Edit failed' });
  }
});

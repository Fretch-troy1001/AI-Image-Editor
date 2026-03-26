import { Router } from 'express';
import { geminiService } from '../services/gemini.js';

export const generateRouter = Router();

generateRouter.post('/generate', async (req, res) => {
  try {
    const { prompt, referenceImages, aspectRatio, imageSize } = req.body;

    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'prompt is required' });
      return;
    }

    const result = await geminiService.generateImage(prompt, { referenceImages, aspectRatio, imageSize });
    res.json(result);
  } catch (error: any) {
    console.error('Generate error:', error.message);
    res.status(500).json({ error: error.message || 'Generation failed' });
  }
});

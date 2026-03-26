import cors from 'cors';
import express from 'express';

export const corsMiddleware = cors({
  origin: 'http://localhost:5173',
  methods: ['GET', 'POST'],
});

export const jsonMiddleware = express.json({ limit: '20mb' });

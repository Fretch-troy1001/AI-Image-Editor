import 'dotenv/config';
import express from 'express';
import { corsMiddleware, jsonMiddleware } from './config/cors.js';
import { generateRouter } from './routes/generate.js';
import { editRouter } from './routes/edit.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(corsMiddleware);
app.use(jsonMiddleware);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', generateRouter);
app.use('/api', editRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

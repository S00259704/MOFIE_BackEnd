import express from 'express';
import cors from 'cors';
import apiRouter from './routes/api.js';
import { connectDB } from './config/db.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(cors());
app.use(express.json());

app.use('/api', apiRouter);
app.use('/api', notFound);
app.use(errorHandler);

try {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  console.error('Check DB_CONN_STRING in .env and that your IP is allowed in Atlas (Network Access).');
  process.exitCode = 1;
}

export default app;

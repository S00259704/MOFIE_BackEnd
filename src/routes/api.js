import { Router } from 'express';

const router = Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

router.get('/hello', (req, res) => {
  res.json({ message: 'Hello from Express!' });
});

export default router;

import { Router } from 'express';
import { dbStatus } from '../config/db.js';
import patientsRouter from './patients.routes.js';
import doctorsRouter from './doctors.routes.js';
import appointmentsRouter from './appointments.routes.js';

const router = Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', database: dbStatus(), time: new Date().toISOString() });
});

router.get('/hello', (req, res) => {
  res.json({ message: 'Hello from Express!' });
});

router.use('/patients', patientsRouter);
router.use('/doctors', doctorsRouter);
router.use('/appointments', appointmentsRouter);

export default router;

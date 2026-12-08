import { Router } from 'express';
import { Doctor } from '../models/doctor.model.js';
import { Appointment } from '../models/appointment.model.js';
import { HttpError } from '../utils/httpError.js';
import { pick } from '../utils/query.js';
import { dayRange, getAvailableSlots, parseDay } from '../services/scheduling.js';

const router = Router();

const EDITABLE = [
  'title', 'firstName', 'lastName', 'registrationNumber', 'specialty',
  'email', 'phone', 'appointmentLengthMinutes', 'active',
];

// GET /api/doctors?active=true
router.get('/', async (req, res) => {
  const filter = {};
  if (req.query.active !== undefined) filter.active = req.query.active === 'true';
  const items = await Doctor.find(filter).sort({ lastName: 1, firstName: 1 });
  res.json({ items });
});

router.post('/', async (req, res) => {
  const doctor = await Doctor.create(pick(req.body, EDITABLE));
  res.status(201).json(doctor);
});

router.get('/:id', async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new HttpError(404, 'Doctor not found');
  res.json(doctor);
});

router.patch('/:id', async (req, res) => {
  const doctor = await Doctor.findByIdAndUpdate(req.params.id, pick(req.body, EDITABLE), {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!doctor) throw new HttpError(404, 'Doctor not found');
  res.json(doctor);
});

// Free booking slots: GET /api/doctors/:id/slots?date=2026-12-09
router.get('/:id/slots', async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new HttpError(404, 'Doctor not found');
  if (!doctor.active) throw new HttpError(400, 'Doctor is not currently taking bookings');
  const day = parseDay(req.query.date);
  const slots = await getAvailableSlots(doctor, day);
  res.json({ doctor: doctor._id, date: req.query.date, slots });
});

// The doctor's diary for a day (US-012): GET /api/doctors/:id/schedule?date=2026-12-09
router.get('/:id/schedule', async (req, res) => {
  const exists = await Doctor.exists({ _id: req.params.id });
  if (!exists) throw new HttpError(404, 'Doctor not found');
  const { from, to } = dayRange(parseDay(req.query.date));
  const items = await Appointment.find({ doctor: req.params.id, start: { $gte: from, $lt: to } })
    .sort({ start: 1 })
    .populate('patient', 'firstName lastName dateOfBirth phone');
  res.json({ items });
});

export default router;

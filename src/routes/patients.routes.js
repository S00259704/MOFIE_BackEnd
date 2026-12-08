import { Router } from 'express';
import { Patient } from '../models/patient.model.js';
import { Appointment } from '../models/appointment.model.js';
import { HttpError } from '../utils/httpError.js';
import { escapeRegex, pagination, pick } from '../utils/query.js';

const router = Router();

const EDITABLE = [
  'firstName', 'lastName', 'dateOfBirth', 'gender', 'email',
  'phone', 'address', 'emergencyContact', 'active',
];

// GET /api/patients?search=murphy&page=1&limit=50
router.get('/', async (req, res) => {
  const { limit, page, skip } = pagination(req.query);
  const filter = {};
  if (req.query.search) {
    const words = String(req.query.search).trim().split(/\s+/).map(escapeRegex);
    // Every word must match one of the fields, so "mary murphy" works
    filter.$and = words.map((w) => {
      const re = new RegExp(w, 'i');
      return { $or: [{ firstName: re }, { lastName: re }, { email: re }, { phone: re }] };
    });
  }
  if (req.query.active !== undefined) filter.active = req.query.active === 'true';

  const [items, total] = await Promise.all([
    Patient.find(filter).sort({ lastName: 1, firstName: 1 }).skip(skip).limit(limit),
    Patient.countDocuments(filter),
  ]);
  res.json({ items, total, page, limit });
});

router.post('/', async (req, res) => {
  const patient = await Patient.create(pick(req.body, EDITABLE));
  res.status(201).json(patient);
});

router.get('/:id', async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) throw new HttpError(404, 'Patient not found');
  res.json(patient);
});

router.patch('/:id', async (req, res) => {
  const patient = await Patient.findByIdAndUpdate(req.params.id, pick(req.body, EDITABLE), {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!patient) throw new HttpError(404, 'Patient not found');
  res.json(patient);
});

// GET /api/patients/:id/appointments?upcoming=true
router.get('/:id/appointments', async (req, res) => {
  const exists = await Patient.exists({ _id: req.params.id });
  if (!exists) throw new HttpError(404, 'Patient not found');

  const filter = { patient: req.params.id };
  if (req.query.upcoming === 'true') filter.start = { $gte: new Date() };

  const items = await Appointment.find(filter)
    .sort({ start: req.query.upcoming === 'true' ? 1 : -1 })
    .populate('doctor', 'title firstName lastName specialty');
  res.json({ items });
});

export default router;

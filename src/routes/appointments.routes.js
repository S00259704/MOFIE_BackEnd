import { Router } from 'express';
import { Appointment, APPOINTMENT_STATUSES } from '../models/appointment.model.js';
import { Patient } from '../models/patient.model.js';
import { Doctor } from '../models/doctor.model.js';
import { HttpError } from '../utils/httpError.js';
import { pagination, pick } from '../utils/query.js';
import { assertNoClash, dayRange, parseDay } from '../services/scheduling.js';

const router = Router();

const MINUTE = 60 * 1000;
const PATIENT_FIELDS = 'firstName lastName dateOfBirth phone email';
const DOCTOR_FIELDS = 'title firstName lastName specialty';

function toDate(value, field) {
  const d = new Date(value);
  if (value === undefined || value === null || Number.isNaN(d.getTime())) {
    throw new HttpError(400, `${field} must be a valid date-time, e.g. 2026-12-09T10:30:00`);
  }
  return d;
}

async function loadActive(Model, id, label) {
  if (!id) throw new HttpError(400, `${label.toLowerCase()} is required`);
  const doc = await Model.findById(id);
  if (!doc) throw new HttpError(404, `${label} not found`);
  if (!doc.active) throw new HttpError(400, `${label} is not active`);
  return doc;
}

function withPeople(query) {
  return query.populate('patient', PATIENT_FIELDS).populate('doctor', DOCTOR_FIELDS);
}

// GET /api/appointments?date=2026-12-09&doctor=...&patient=...&status=booked
// or use from/to (ISO date-times) instead of date
router.get('/', async (req, res) => {
  const { limit, page, skip } = pagination(req.query, { defaultLimit: 100, maxLimit: 500 });
  const filter = {};
  if (req.query.doctor) filter.doctor = req.query.doctor;
  if (req.query.patient) filter.patient = req.query.patient;
  if (req.query.status) {
    const statuses = String(req.query.status).split(',');
    const bad = statuses.filter((s) => !APPOINTMENT_STATUSES.includes(s));
    if (bad.length) throw new HttpError(400, `Unknown status: ${bad.join(', ')}`);
    filter.status = { $in: statuses };
  }
  if (req.query.date) {
    const { from, to } = dayRange(parseDay(req.query.date));
    filter.start = { $gte: from, $lt: to };
  } else if (req.query.from || req.query.to) {
    filter.start = {};
    if (req.query.from) filter.start.$gte = toDate(req.query.from, 'from');
    if (req.query.to) filter.start.$lt = toDate(req.query.to, 'to');
  }

  const [items, total] = await Promise.all([
    withPeople(Appointment.find(filter).sort({ start: 1 }).skip(skip).limit(limit)),
    Appointment.countDocuments(filter),
  ]);
  res.json({ items, total, page, limit });
});

// Book an appointment (US-001 / US-005)
// Body: { patient, doctor, start, end?, type?, reason? }  end defaults to the doctor's slot length
router.post('/', async (req, res) => {
  const patient = await loadActive(Patient, req.body?.patient, 'Patient');
  const doctor = await loadActive(Doctor, req.body?.doctor, 'Doctor');

  const start = toDate(req.body.start, 'start');
  const end = req.body.end
    ? toDate(req.body.end, 'end')
    : new Date(start.getTime() + doctor.appointmentLengthMinutes * MINUTE);

  if (start < new Date()) throw new HttpError(400, 'Cannot book an appointment in the past');

  await assertNoClash({ doctor: doctor._id, patient: patient._id, start, end });

  const appointment = await Appointment.create({
    ...pick(req.body, ['type', 'reason']),
    patient: patient._id,
    doctor: doctor._id,
    start,
    end,
  });
  res.status(201).json(await withPeople(Appointment.findById(appointment._id)));
});

router.get('/:id', async (req, res) => {
  const appointment = await withPeople(Appointment.findById(req.params.id));
  if (!appointment) throw new HttpError(404, 'Appointment not found');
  res.json(appointment);
});

// Reschedule, change doctor/type/reason, or update status (check-in, complete, no-show)
router.patch('/:id', async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) throw new HttpError(404, 'Appointment not found');
  if (appointment.status === 'cancelled') {
    throw new HttpError(400, 'Cancelled appointments cannot be changed. Book a new one instead.');
  }

  const changes = pick(req.body, ['type', 'reason', 'status']);
  if (changes.status === 'cancelled') {
    throw new HttpError(400, 'Use POST /api/appointments/:id/cancel to cancel');
  }

  const moving = ['start', 'end', 'doctor'].some((f) => req.body?.[f] !== undefined);
  if (moving) {
    const doctor = req.body.doctor
      ? await loadActive(Doctor, req.body.doctor, 'Doctor')
      : await Doctor.findById(appointment.doctor);
    const start = req.body.start ? toDate(req.body.start, 'start') : appointment.start;
    const length = appointment.end - appointment.start;
    const end = req.body.end
      ? toDate(req.body.end, 'end')
      : req.body.start
        ? new Date(start.getTime() + length)
        : appointment.end;

    if (req.body.start && start < new Date()) {
      throw new HttpError(400, 'Cannot move an appointment into the past');
    }
    await assertNoClash({
      doctor: doctor._id,
      patient: appointment.patient,
      start,
      end,
      excludeId: appointment._id,
    });
    Object.assign(changes, { doctor: doctor._id, start, end });
  }

  appointment.set(changes);
  await appointment.save();
  res.json(await withPeople(Appointment.findById(appointment._id)));
});

// POST /api/appointments/:id/cancel   Body: { reason? }
router.post('/:id/cancel', async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) throw new HttpError(404, 'Appointment not found');
  if (appointment.status === 'cancelled') throw new HttpError(400, 'Already cancelled');
  if (appointment.status === 'completed') {
    throw new HttpError(400, 'Completed appointments cannot be cancelled');
  }
  appointment.set({
    status: 'cancelled',
    cancelledAt: new Date(),
    cancellationReason: req.body?.reason,
  });
  await appointment.save();
  res.json(await withPeople(Appointment.findById(appointment._id)));
});

export default router;

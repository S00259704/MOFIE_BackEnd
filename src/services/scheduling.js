import mongoose from 'mongoose';
import { Appointment, ACTIVE_STATUSES } from '../models/appointment.model.js';
import { clinicHours } from '../config/clinic.js';
import { HttpError } from '../utils/httpError.js';

const MINUTE = 60 * 1000;

// "2026-12-09" -> Date at local midnight. Times are in the server's time zone.
export function parseDay(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!match) throw new HttpError(400, 'date must be in the format YYYY-MM-DD');
  const [, y, m, d] = match.map(Number);
  const day = new Date(y, m - 1, d);
  if (day.getMonth() !== m - 1) throw new HttpError(400, 'Invalid date');
  return day;
}

export function dayRange(day) {
  const from = new Date(day);
  const to = new Date(day);
  to.setDate(to.getDate() + 1);
  return { from, to };
}

function at(day, hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}

// Appointments that overlap [start, end) and still take up time.
export function findOverlapping({ field, id, start, end, excludeId }) {
  const query = {
    [field]: id,
    status: { $in: ACTIVE_STATUSES },
    start: { $lt: end },
    end: { $gt: start },
  };
  if (excludeId) query._id = { $ne: new mongoose.Types.ObjectId(String(excludeId)) };
  return Appointment.findOne(query);
}

// Throws 409 if the doctor or the patient already has something at that time.
export async function assertNoClash({ doctor, patient, start, end, excludeId }) {
  const doctorClash = await findOverlapping({ field: 'doctor', id: doctor, start, end, excludeId });
  if (doctorClash) {
    throw new HttpError(409, 'The doctor already has an appointment at this time', {
      clashesWith: doctorClash._id,
    });
  }
  const patientClash = await findOverlapping({ field: 'patient', id: patient, start, end, excludeId });
  if (patientClash) {
    throw new HttpError(409, 'The patient already has an appointment at this time', {
      clashesWith: patientClash._id,
    });
  }
}

// Free slots for one doctor on one day, based on clinic hours and existing bookings.
export async function getAvailableSlots(doctor, day) {
  if (!clinicHours.days.includes(day.getDay())) return [];

  const length = doctor.appointmentLengthMinutes * MINUTE;
  const open = at(day, clinicHours.open);
  const close = at(day, clinicHours.close);
  const lunch = clinicHours.lunch && {
    start: at(day, clinicHours.lunch.start),
    end: at(day, clinicHours.lunch.end),
  };

  const booked = await Appointment.find({
    doctor: doctor._id,
    status: { $in: ACTIVE_STATUSES },
    start: { $lt: close },
    end: { $gt: open },
  }).select('start end');

  const now = new Date();
  const slots = [];
  for (let t = open.getTime(); t + length <= close.getTime(); t += length) {
    const start = new Date(t);
    const end = new Date(t + length);
    if (start < now) continue;
    if (lunch && start < lunch.end && end > lunch.start) continue;
    if (booked.some((a) => a.start < end && a.end > start)) continue;
    slots.push({ start, end });
  }
  return slots;
}

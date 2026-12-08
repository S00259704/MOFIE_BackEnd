import mongoose from 'mongoose';

export const APPOINTMENT_TYPES = ['consultation', 'follow-up', 'test', 'certificate', 'other'];
export const APPOINTMENT_STATUSES = ['booked', 'checked-in', 'completed', 'cancelled', 'no-show'];

// Statuses that still occupy the doctor's time (used for clash checks)
export const ACTIVE_STATUSES = ['booked', 'checked-in', 'completed'];

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    type: { type: String, enum: APPOINTMENT_TYPES, default: 'consultation' },
    // Short reason given when booking. Not clinical notes.
    reason: { type: String, trim: true, maxlength: 500 },
    status: { type: String, enum: APPOINTMENT_STATUSES, default: 'booked' },
    cancelledAt: Date,
    cancellationReason: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

appointmentSchema.pre('validate', function () {
  if (this.start && this.end && this.end <= this.start) {
    this.invalidate('end', 'End time must be after start time');
  }
});

// Doctor's diary and patient's history are the two main queries
appointmentSchema.index({ doctor: 1, start: 1 });
appointmentSchema.index({ patient: 1, start: -1 });

export const Appointment = mongoose.model('Appointment', appointmentSchema);

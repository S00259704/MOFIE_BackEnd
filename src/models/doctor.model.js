import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema(
  {
    title: { type: String, default: 'Dr', trim: true },
    firstName: { type: String, required: true, trim: true, maxlength: 100 },
    lastName: { type: String, required: true, trim: true, maxlength: 100 },
    // Medical Council registration number
    registrationNumber: { type: String, required: true, unique: true, trim: true },
    specialty: { type: String, default: 'General Practice', trim: true },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    phone: { type: String, trim: true },
    // Default length of a booking with this doctor, used to build free slots
    appointmentLengthMinutes: { type: Number, default: 15, min: 5, max: 240 },
    active: { type: Boolean, default: true },
    // Later: signature/stamp images for prescriptions (US-018)
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

doctorSchema.virtual('displayName').get(function () {
  return `${this.title} ${this.firstName} ${this.lastName}`;
});

export const Doctor = mongoose.model('Doctor', doctorSchema);

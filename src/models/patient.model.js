import mongoose from 'mongoose';

// Personal and contact details only. Medical information is deliberately kept
// in separate collections (consultations, prescriptions, ...) so that admin and
// reception screens can read patient profiles without exposing clinical data.
const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true },
    line2: { type: String, trim: true },
    town: { type: String, trim: true },
    county: { type: String, trim: true },
    eircode: { type: String, trim: true, uppercase: true },
  },
  { _id: false },
);

const patientSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 100 },
    lastName: { type: String, required: true, trim: true, maxlength: 100 },
    dateOfBirth: {
      type: Date,
      required: true,
      validate: {
        validator: (d) => d <= new Date(),
        message: 'Date of birth cannot be in the future',
      },
    },
    gender: { type: String, enum: ['female', 'male', 'other', 'prefer-not-to-say'] },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    phone: { type: String, required: true, trim: true },
    address: addressSchema,
    emergencyContact: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
      relationship: { type: String, trim: true },
    },
    active: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

patientSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Fast lookups by name for reception (US-006)
patientSchema.index({ lastName: 1, firstName: 1 });

export const Patient = mongoose.model('Patient', patientSchema);

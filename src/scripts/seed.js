// Adds sample doctors and patients so there is something to book.
// Only adds to an empty collection, so it never overwrites real data.
// Run with: npm run seed
import { connectDB, disconnectDB } from '../config/db.js';
import { Doctor } from '../models/doctor.model.js';
import { Patient } from '../models/patient.model.js';

const doctors = [
  { firstName: 'Aoife', lastName: 'Byrne', registrationNumber: 'MCRN-401234', specialty: 'General Practice', email: 'a.byrne@mofie.test', appointmentLengthMinutes: 15 },
  { firstName: 'Ciarán', lastName: 'Walsh', registrationNumber: 'MCRN-405678', specialty: 'General Practice', email: 'c.walsh@mofie.test', appointmentLengthMinutes: 15 },
  { firstName: 'Niamh', lastName: 'Kelly', registrationNumber: 'MCRN-409012', specialty: 'Women’s Health', email: 'n.kelly@mofie.test', appointmentLengthMinutes: 30 },
];

const patients = [
  { firstName: 'Mary', lastName: 'Murphy', dateOfBirth: '1984-03-12', gender: 'female', phone: '087 123 4567', email: 'mary.murphy@example.com', address: { line1: '12 Main Street', town: 'Sligo', county: 'Sligo', eircode: 'F91 X2Y3' } },
  { firstName: 'Seán', lastName: "O'Brien", dateOfBirth: '1972-11-02', gender: 'male', phone: '086 234 5678', email: 'sean.obrien@example.com', address: { line1: '4 Church Road', town: 'Galway', county: 'Galway', eircode: 'H91 A1B2' } },
  { firstName: 'Emma', lastName: 'Doyle', dateOfBirth: '1999-07-25', gender: 'female', phone: '085 345 6789', email: 'emma.doyle@example.com' },
  { firstName: 'Liam', lastName: 'Ryan', dateOfBirth: '2015-01-30', gender: 'male', phone: '083 456 7890', emergencyContact: { name: 'Claire Ryan', phone: '083 111 2222', relationship: 'Mother' } },
];

async function seedIfEmpty(Model, rows, label) {
  const count = await Model.countDocuments();
  if (count > 0) {
    console.log(`${label}: ${count} already exist, skipped`);
    return;
  }
  await Model.insertMany(rows);
  console.log(`${label}: added ${rows.length}`);
}

try {
  await connectDB();
  await Doctor.syncIndexes();
  await seedIfEmpty(Doctor, doctors, 'Doctors');
  await seedIfEmpty(Patient, patients, 'Patients');
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}

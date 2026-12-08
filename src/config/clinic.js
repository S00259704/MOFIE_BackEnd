// Opening hours used to build bookable slots.
// Later this can move into a per-doctor "availability" collection.
export const clinicHours = {
  open: '09:00',
  close: '17:00',
  // 0 = Sunday ... 6 = Saturday
  days: [1, 2, 3, 4, 5],
  lunch: { start: '13:00', end: '14:00' },
};

// Booking rules. Edit here for now; can move to admin settings later.
export const BOOKING = {
  stepMin: 30,
  leadMin: 60,
  maxAdvanceDays: 60,
  holdMinutes: 10,
  maxLiveHoldsPerPhone: 2,
  maxHoldsPerPhonePerHour: 5,
  minDepositPaise: 100, // Razorpay minimum is Rs 1
} as const;

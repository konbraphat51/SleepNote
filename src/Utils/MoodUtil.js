// SleepNote — helpers for normalizing the mood score (1–10) typed into a slot.

// Lowest and highest accepted mood score.
export const MoodMin = 1
export const MoodMax = 10

// Convert raw typed text into a score, or null when empty. "0" becomes 10; values over 10 keep the last digit.
export function parseMood(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '')
  if (digits === '') return null
  let score = parseInt(digits, 10)
  if (score > MoodMax) score = parseInt(digits.slice(-1), 10)
  return score === 0 ? MoodMax : score
}

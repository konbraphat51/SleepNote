// SleepNote — shared reactive clock that refreshes often enough to track the current 30-minute slot.

import { ref } from 'vue'

// How often the shared clock is refreshed, in milliseconds.
const TickIntervalMs = 30_000

const now = ref(new Date())
let isTicking = false

/**
 * Returns a reactive ref holding the current date, updated periodically.
 * The timer starts on the first call and is shared by every caller.
 */
export function useCurrentTime() {
  if (!isTicking) {
    isTicking = true
    setInterval(() => {
      now.value = new Date()
    }, TickIntervalMs)
  }
  return now
}

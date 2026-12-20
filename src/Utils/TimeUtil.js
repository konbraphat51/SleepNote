// SleepNote — pure date/time helpers for the 30-minute slot grid.

import { MinutesPerSlot } from '../Constants/DiaryConstants.js'

// Zero-pad a number to two digits.
function pad2(value) {
  return String(value).padStart(2, '0')
}

// Number of days in the given month (month is 0-based).
export function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate()
}

// Stable "YYYY-MM" key for a month (month is 0-based).
export function formatMonthKey(year, monthIndex) {
  return `${year}-${pad2(monthIndex + 1)}`
}

// Parse a "YYYY-MM" key into { year, monthIndex }.
export function parseMonthKey(key) {
  const [year, month] = key.split('-').map(Number)
  return { year, monthIndex: month - 1 }
}

// Wall-clock "HH:MM" time for a slot index (0..47).
export function formatSlotTime(slotIndex) {
  const totalMinutes = slotIndex * MinutesPerSlot
  return `${pad2(Math.floor(totalMinutes / 60))}:${pad2(totalMinutes % 60)}`
}

// Format a duration in minutes as "HH:MM".
export function formatDuration(totalMinutes) {
  return `${pad2(Math.floor(totalMinutes / 60))}:${pad2(totalMinutes % 60)}`
}

// Day-of-week for a date (0 = Sunday).
export function getWeekday(year, monthIndex, day) {
  return new Date(year, monthIndex, day).getDay()
}

// Index (0..47) of the 30-minute slot that contains the given local time.
export function getSlotIndexAt(date) {
  return Math.floor((date.getHours() * 60 + date.getMinutes()) / MinutesPerSlot)
}

// Whether the calendar day (month is 0-based) is the same local day as date.
export function isSameDay(year, monthIndex, day, date) {
  return year === date.getFullYear() && monthIndex === date.getMonth() && day === date.getDate()
}

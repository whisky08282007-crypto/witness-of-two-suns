// Shared helpers for real-history event files.
import { ERAS } from '../eras.js';

// Era index whose calendar span contains a date (negative = BCE).
export function eraForDate(date) {
  const i = ERAS.findIndex((e) => date < e.dates[1]);
  return i < 0 ? ERAS.length - 1 : i;
}

// Builds a real-history event: era from its date, default choice = as recorded.
export function earthEvent(o) {
  const i = eraForDate(o.date);
  return { track: 'earth', weight: 5, era: [i, Math.min(i + 1, ERAS.length - 1)], ...o, default: 'history' };
}

export const asItHappened = (text, effects, extra = {}) =>
  ({ id: 'history', label: 'Let it happen as recorded', hint: 'History takes its documented course.', text, effects, ...extra });

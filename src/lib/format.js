import { NOW } from '../data/seed.js';
const DAY = 1440;
export const clock = (t) => {
  const m = ((t % DAY) + DAY) % DAY, h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
export const when = (t) => {
  const d = Math.floor(t / DAY) - Math.floor(NOW / DAY);
  if (d === 0) return clock(t);
  if (d === -1) return `Yesterday, ${clock(t)}`;
  if (d === 1) return `Tomorrow, ${clock(t)}`;
  return d < 0 ? `${-d} days ago` : `In ${d} days`;
};
export const dueText = (t) => (t < NOW ? `Overdue since ${when(t).replace('Yesterday', 'yesterday')}` : `Due ${when(t).replace('Tomorrow', 'tomorrow').replace('In', 'in')}`);
export const waited = (since) => {
  const m = NOW - since, h = Math.floor(m / 60);
  return h < 1 ? `${m} min` : `${h} h`;
};
export const initials = (name) => name.split(' ').map((w) => w[0]).join('');
export const first = (name) => name.split(' ')[0];

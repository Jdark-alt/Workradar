// Names and times, said plainly. Times follow the demo clock and its time zone, never the browser's.
const DAY = 86400000;
export const first = (name) => name.split(' ')[0];
export const initials = (name) => name.split(' ').map((w) => w[0]).join('');
export const lower = (s) => s[0].toLowerCase() + s.slice(1);

export function makeClock(now, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  // What the clock on the wall shows, kept as a UTC number so days are easy to count.
  const wall = (t) => {
    const p = Object.fromEntries(parts.formatToParts(new Date(t)).map((x) => [x.type, +x.value]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  };
  const today = Math.floor(wall(now) / DAY);
  const days = (t) => Math.floor(wall(t) / DAY) - today;
  const say = (t, options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(t);
  const clock = (t) => { const d = new Date(wall(t)), h = d.getUTCHours(); return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
  const when = (t) => {
    const d = days(t);
    if (d === 0) return clock(t);
    if (d === -1) return `Yesterday, ${clock(t)}`;
    if (d === 1) return `Tomorrow, ${clock(t)}`;
    return d < 0 ? `${-d} days ago` : `In ${d} days`;
  };
  // The real moment when the wall shows a given time.
  const real = (t) => new Date(t - (wall(t) - t)).toISOString();
  const DATE = { day: 'numeric', month: 'short' };
  // A day, as a number counted from today.
  const dayDate = (n) => say((today + n) * DAY, DATE);
  const dayName = (n) => ({ '-1': 'Yesterday', 0: 'Today', 1: 'Tomorrow' }[n] ?? (n > 1 && n < 7 ? say((today + n) * DAY, { weekday: 'long' }) : dayDate(n)));
  const weekday = (t) => dayName(days(t));
  return {
    now, days, clock, when, dayName, dayDate,
    daysTo: (date) => Date.parse(date) / DAY - today,
    // A calendar day such as 2026-12-28, counted from today.
    date: (day) => new Date((today + day) * DAY).toISOString().slice(0, 10),
    moment: (date, hours) => real(Date.parse(`${date}T${hours}:00Z`)),
    // For lists, where space is tight.
    short: (t) => (new Date(t) < new Date(now) ? 'Overdue' : days(t) === 1 ? when(t) : `Due ${days(t) === 0 ? clock(t) : weekday(t)}`),
    due: (t) => (new Date(t) < new Date(now) ? `Overdue since ${lower(when(t))}` : `Due ${lower(when(t))}`),
    done: (t) => (days(t) === 0 ? `Done at ${clock(t)}` : `Done ${lower(when(t))}`),
    until: (t) => {
      const d = days(t);
      return `Snoozed until ${d <= 1 ? lower(when(t)) : `${weekday(t)}, ${clock(t)}`}`;
    },
    waited: (since) => { const m = Math.floor((new Date(now) - new Date(since)) / 60000), h = Math.floor(m / 60); return h < 1 ? `${m} min` : `${h} h`; },
    // A real moment, from a number of days after today and an hour.
    at: (day, hour) => real((today + day) * DAY + hour * 3600000),
    toMonday: ((8 - new Date(today * DAY).getUTCDay()) % 7) || 7,
  };
}

// The choices in the Snooze menu. "Later today" goes away once the evening has come.
export const snoozeTimes = (time) => [
  ['Later today', time.at(0, 18)], ['Tomorrow morning', time.at(1, 9)], ['Next week', time.at(time.toMonday, 9)],
].filter(([, t]) => new Date(t) > new Date(time.now));

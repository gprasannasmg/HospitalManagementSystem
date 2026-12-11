// Fixed 30-minute slots, 09:00 - 16:30 (each slot is identified by its start time)
const SLOTS = [];
for (let h = 9; h < 17; h++) for (const m of ['00', '30']) SLOTS.push(`${String(h).padStart(2, '0')}:${m}`);

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n) => String(n).padStart(2, '0');

const todayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const nowHM = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// A slot is "past" if its date is before today, or it is today and the slot has already started
const isPast = (date, slot) => date < todayStr() || (date === todayStr() && slot <= nowHM());
const dayName = (date) => DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];

module.exports = { SLOTS, todayStr, isPast, dayName };

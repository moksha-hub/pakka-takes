// The stress test matrix. Model labels only: the latest model's ID comes from the environment.
export const CATEGORIES = Object.freeze({
  odd_hundred: 'Entry ticket price is 150 rupees.',
  thousands: 'The monthly fee is 1250 rupees.',
  lakh: 'The first prize is 1,50,000 rupees.',
  time: 'The show starts at 6:45 PM.',
  decimal: 'The station is 2.5 km away.',
  percent: 'Get 15 percent off today.',
  code: 'Your pickup code is 4821.',
  pair: 'Buy 2 shirts and get 1 free.',
});

const FOCUS_CODES = ['hi-IN', 'te-IN', 'ta-IN', 'kn-IN'];
const TAGS = ['', '<whisper>', '<shout>', '<happy>', '<sad>', '<angry>'];
const TICKETS = ['Only 15 tickets are left.', 'Only 50 tickets are left.'];
const CONDITIONS = { phone: { rate: 8000 }, fast: { pace: 1.5 } };
const MODELS = ['flash', 'latest'];

function job(group, variant, announcement, code, model, extra = {}) {
  const sentence = Object.values(CATEGORIES).indexOf(announcement);
  const number = announcement.match(/\d[\d,.:]*\d|\d/)[0].replace(/\D/g, '');
  const id = [group, variant, sentence < 0 ? `n${number}` : `c${sentence}`, code, model].join('_');
  return { id, group, variant, announcement, code, model, tag: '', ...extra };
}

export function buildPlan(codes) {
  const numbers = Object.entries(CATEGORIES).flatMap(([name, announcement]) =>
    codes.flatMap(code => MODELS.map(model => job('numbers', name, announcement, code, model))));
  // Emotion tags are a feature of the latest model only.
  const delivery = TAGS.flatMap(tag => FOCUS_CODES.flatMap(code => TICKETS.map(announcement =>
    job('delivery', tag.replace(/\W/g, '') || 'plain', announcement, code, 'latest', { tag }))));
  const conditions = Object.entries(CONDITIONS).flatMap(([name, settings]) =>
    FOCUS_CODES.flatMap(code => [TICKETS[0], CATEGORIES.odd_hundred].flatMap(announcement =>
      MODELS.map(model => job('conditions', name, announcement, code, model, settings)))));
  return [...numbers, ...delivery, ...conditions];
}

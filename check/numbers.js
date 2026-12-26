// Deterministic number reading and the pass/hold rule. No network access.

// Indic digit blocks sit 0x80 apart, from Devanagari (U+0966) to Malayalam (U+0D66).
const MIN_MEANING = 0.5;
const FIRST_ZERO = 0x0966;
const LAST_NINE = 0x0d6f;
const BLOCK = 0x80;
// Western (1,500,000) or Indian (15,00,000) grouping only, so "15,50" stays two numbers.
const NUMBER = /(?:\d{1,3}(?:,\d{3})+(?!\d)|\d{1,2}(?:,\d{2})*,\d{3}(?!\d)|\d+)(?:\.\d+)?/g;
// A digit followed by one of these is a larger number than the digit alone.
const SCALES = [
  'hundred', 'thousand', 'lakhs?', 'lacs?', 'million', 'billion', 'crores?', 'k(?![a-z])',
  'सौ', 'हज़ार', 'हजार', 'लाख', 'करोड़', 'करोड', 'कोटी', 'शंभर',
  'শত', 'হাজার', 'লাখ', 'লক্ষ', 'কোটি', 'நூறு', 'ஆயிர', 'லட்ச', 'இலட்ச', 'கோடி',
  'వంద', 'వేల', 'వేలు', 'వెయ్యి', 'లక్ష', 'కోటి', 'కోట్ల', 'ನೂರ', 'ಸಾವಿರ', 'ಲಕ್ಷ', 'ಕೋಟಿ',
  'നൂറ', 'ആയിര', 'ലക്ഷ', 'കോടി', 'સો', 'હજાર', 'લાખ', 'કરોડ',
  'ਸੌ', 'ਹਜ਼ਾਰ', 'ਹਜਾਰ', 'ਲੱਖ', 'ਕਰੋੜ', 'ଶହ', 'ହଜାର', 'ଲକ୍ଷ', 'କୋଟି',
];
const SCALED = new RegExp(`\\d\\s*(?:${SCALES.join('|')})`.normalize('NFC'), 'i');
const CONFUSABLE = new Map([13, 14, 15, 16, 17, 18, 19].flatMap(n => {
  const tens = (n - 10) * 10;
  return [[n, tens], [tens, n]];
}));

export function toAsciiDigits(text) {
  return Array.from(text, char => {
    const code = char.codePointAt(0);
    const digit = (code - FIRST_ZERO) % BLOCK;
    return code >= FIRST_ZERO && code <= LAST_NINE && digit < 10 ? String(digit) : char;
  }).join('');
}

const parse = token => Number(token.replaceAll(',', ''));

// Recognizers write "9" as "9:00" on some runs. Both mean the same hour.
const WHOLE_HOUR = /(\d):00(?!\d)/g;

export function numbersIn(text) {
  return (toAsciiDigits(text).replace(WHOLE_HOUR, '$1').match(NUMBER) ?? []).map(parse);
}

export function hasScaleWord(text) {
  return SCALED.test(toAsciiDigits(text).normalize('NFC'));
}

export function sameNumbers(first, second) {
  const sorted = list => [...list].sort((a, b) => a - b).join('|');
  return sorted(first) === sorted(second);
}

// A translation may reorder numbers. Speech must follow the order of the script it was given.
export function matches({ label, numbers }, expected, order = expected) {
  if (numbers === null) return false;
  return label === 'Translation' ? sameNumbers(numbers, expected) : numbers.join('|') === order.join('|');
}

export function plantWrongNumber(text) {
  return toAsciiDigits(text).replace(new RegExp(NUMBER.source), token => {
    const value = parse(token);
    return String(CONFUSABLE.get(value) ?? value + 1);
  });
}

function problemWith(reading, expected, order) {
  const { label, numbers } = reading;
  if (numbers === null) return `${label}: the number could not be read`;
  if (matches(reading, expected, order)) return null;
  return `${label} read ${numbers.join(', ') || 'no number'}, expected ${expected.join(', ')}`;
}

export function judge({ expected, order = expected, readings, degraded, meaning = 1 }) {
  const reasons = [
    expected.length ? null : 'There is no number to check',
    readings.length ? null : 'There is no speech evidence',
    ...readings.map(reading => problemWith(reading, expected, order)),
    degraded ? 'Dictate returned degraded output' : null,
    !Number.isFinite(meaning) || meaning < MIN_MEANING || meaning > 1 ? 'Sarvam Prism meaning check failed' : null,
  ].filter(Boolean);
  return { pass: reasons.length === 0, reasons };
}

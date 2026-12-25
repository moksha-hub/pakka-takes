// Numbers in a transcript: digits are read in code, number words go to Sarvam 105B.
import { numbersIn, hasScaleWord } from './numbers.js';

// `count` is how many numbers the announcement has. Fewer digits than that can mean one was
// written as a word. 105B is asked once per distinct text and never sees the expected values.
export function createReader(client, count) {
  const asked = new Map();
  return async text => {
    if (!text.trim()) return null;
    const digits = numbersIn(text);
    if (digits.length >= count && !hasScaleWord(text)) return digits;
    if (!asked.has(text)) asked.set(text, client.readNumbers(text));
    return asked.get(text);
  };
}

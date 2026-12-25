# Kannada: Rs 150 came back as Rs 100

Real API runs on 25 December 2026 with `bulbul:v4-flash` and `saaras:v4`, unless stated.

## What we saw

`Entry ticket price is Rs 150.` was translated correctly into Kannada. After speech and transcription the price read **0**. The checker held the clip.

## Narrowing it down

| Test | Result | Data |
|---|---|---|
| Five Kannada voices on v4 Flash and one on v3, three takes each, `ರೂ. 150` | 0 of 18 read 150 | [kannada.json](check/kannada.json) |
| Same voice with 15, 50, 1500 | 9 of 9 correct | [kannada.json](check/kannada.json) |
| Saved clips in Saaras verbatim mode | No mode recovered 150 | [kannada-modes.json](check/kannada-modes.json) |
| `150 ರೂಪಾಯಿ` against `ನೂರೈವತ್ತು ರೂಪಾಯಿ` | digits 0 of 3, words 3 of 3 | [kannada-words.json](check/kannada-words.json) |
| Same for 250 | digits 0 of 3, words 3 of 3 | [kannada-words.json](check/kannada-words.json) |
| Twelve amounts, `enable_preprocessing` off and on, two takes each | 120, 150, 250, 350, 450 and 750 failed every time with either setting | [kannada-sweep.json](check/kannada-sweep.json) |
| 120, 150, 250 and 750 in ten languages, one take each | 36 of 36 correct outside Kannada, 0 of 4 in Kannada | [languages.json](check/languages.json) |

In the sweep, 100, 125, 199, 999 and 2500 read correctly. 105 read correctly three times out of four.

## The repair

When a generated clip is held, Sarvam 105B rewrites the numbers as words and Bulbul speaks it again. The new clip must pass the same number, order and meaning checks. All six failing amounts passed after repair, one run each ([kannada-repair.json](check/kannada-repair.json)).

## Across announcements

Four announcements, ten languages, clean and with a planted wrong number, before the repair was added ([live.json](check/live.json)):

- Planted faults held: 40 of 40. These are faults we introduced, not model errors.
- Clean clips passed: 38 of 40. One hold was the Kannada price. The other was a false alarm: Saaras wrote 9 as `9:00`, which the number reader now treats as 9.

## Follow-up

A later test ran both Sarvam speech models on more amounts and compared speech length, which needs no recognizer. It points to the tens being left out of the speech. See [STRESS.md](STRESS.md).

## Limits

No Kannada speaker has listened to these clips, so we cannot say whether the speech or the recognition is wrong. The digit and word comparison suggests the way digits are spoken matters. Samples are small, use one sentence shape, and results may change when the models change.

## Reproduce

These spend credits. Set `SARVAM_API_KEY`, then run `node check/voice_control.mjs`, `check/verbatim_control.mjs`, `check/words_control.mjs`, `check/sweep_control.mjs`, `check/languages_control.mjs` or `check/repair_control.mjs`.

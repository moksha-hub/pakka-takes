# Stress test: Sarvam's latest TTS model against Bulbul v4 Flash

Real API runs on 25 December 2026. Each clip was transcribed by Saaras v4 and Dictate, and passed only if all three readings had the right numbers in the right order. Voice `shubh_hi_ads`. The latest model's ID is not published here.

## Same 80 sentences through both models

Eight kinds of number (price, thousands, lakh, time, decimal, percentage, pickup code, pair of counts) in ten languages.

| Outcome per 80 clips | Bulbul v4 Flash | Latest model |
|---|---:|---:|
| Passed first time | 75 | 75 |
| Held first, passed after repair | 3 | 3 |
| Still held after repair | 2 | 2 |

[Inspect the 80 matched prompts](https://moksha-hub.github.io/pakka-takes/check/pairs.html). I joined the saved first takes by language, category and exact English prompt. The checker passed both on 74 pairs and held both on four. It held only the latest model on the Kannada lakh prompt and only Flash on the Malayalam lakh prompt. Both one-sided holds involved number extraction. The equal totals do not establish equivalent speech quality.

The four shared holds were Kannada 150 and 1250, Bengali 1,50,000 and a Malayalam pair of counts. The first three passed after retries for both models. The Malayalam pair stayed unresolved. These are historical pipeline decisions. A transcript mismatch alone cannot identify the faulty stage or establish what a listener heard. This comparison excludes the 48 delivery and 32 condition recordings.

## Latest model only: emotion tags

`Only 15 tickets are left.` and `Only 50 tickets are left.` in Hindi, Telugu, Tamil and Kannada, plain and with whisper, shout, happy, sad and angry tags: **48 of 48 passed**. No listener confirmed how strongly each tag was performed.

## Both models: phone quality and fast speech

8 kHz audio and pace 1.5, in four languages with two sentences. Each model passed 14 of 16. All four misses across both models were Kannada 150, and the repair fixed each one.

## Kannada drops the tens

| Amounts | v4 Flash | Latest model |
|---|---|---|
| 110, 120, 130, 150, 160, 170, 190, 310, 620, 1250 | 0 of 10 | 0 of 10 |
| 140, 180, 840, 2340 | 4 of 4 | 4 of 4 |
| 10, 50, 90, 101, 105, 111, 125, 155, 199, 300, 1005, 1500 | 12 of 12 | 12 of 12 |

In the failing group the last two digits disappeared: 150 came back as 100, 620 as 600, 1250 as 1200. In our samples this happened when a number ended in 10, 20, 30, 50, 60, 70 or 90 after hundreds, while 40 and 80 survived. That is one or a few amounts per ending, so treat the pattern as a lead.

### Is it the speech or the recognizer?

We measured speech length, which needs no recognizer. Five takes each on v4 Flash:

| Amount | Only the hundreds (100, 200, 700) | The amount in digits | The amount in words |
|---|---:|---:|---:|
| 150 | 2.39 s | 2.36 s | 2.68 s |
| 250 | 2.40 s | 2.48 s | 2.71 s |
| 750 | 2.53 s | 2.57 s | 2.84 s |
| 125 (reads correctly) | 2.24 s (100) | 3.05 s | 2.83 s |

A failing amount takes about as long to say as the bare hundred. This points to the tens being left out of the speech. A Kannada listener has not yet confirmed it.

## Translate breaks Bengali lakh amounts

`1,50,000` came back from Sarvam Translate as `1,50, 000`, with a space, and both speech models then said the wrong amount. It happened for 1,50,000 and 2,50,000 in Bengali. The other 38 of 40 translations across ten languages were intact.

## Data

[stress.json](check/stress.json) · [rescore.json](check/rescore.json) · [kannada-tens.json](check/kannada-tens.json) · [kannada-duration.json](check/kannada-duration.json) · [translate-lakh.json](check/translate-lakh.json)

`node check/stress_report.mjs` summarises the stored results without API calls. To rerun, set `SARVAM_API_KEY` and `TTS_MODEL`, then run `node check/stress.mjs`. It spends credits.

One run per clip, one voice, short sentences. Results can change when the models change.

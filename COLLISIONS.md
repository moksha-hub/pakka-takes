# When two prices share one transcript

[Try the comparison](https://moksha-hub.github.io/pakka-takes/check/collisions.html) · [Earlier paired trial](TRIAL.md)

Run `node --test check/tests/collisions.test.js` to reproduce transcript counts using the public [offline readings](check/views.json), [latest model results](check/transfer.json) and [Flash controls](check/amount.json). The files contain synthetic prompt measurements. Private audio is excluded. The acoustic ranking below is an additional local experiment and needs the original recordings to recompute.

## Question

Can a team flag different prices that come back as the same reading, even without sending audio to another service? Use the 108 saved Kannada recordings with 27 prices in each of two templates, two written forms and one voice. There are 351 unordered pairs per form. A reference collision means Saaras returned the same single digit sequence for the two prices within each of the two templates. Missing digits do not count as a match. This proxy misses single incorrect prices and cannot establish what a listener hears.

## Results

Saaras has 19 such pairs with digits and zero with number words. These 19 pairs share recordings, so they are not 19 independent mistakes. No new synthesis or actual call traffic is involved.

The local detector compares full nonempty offline IndicConformer transcripts within each template, across prices at the same channel setting. It flags a pair if they match in any of ten views (two templates times five channels). In the clean view alone it found 17 of the 19 reference pairs. Across the views it flagged 19 of 19, with zero additional flags and none among the word recordings. This is exploratory analysis on a development set.

I tested the same method separately on 24 older Flash clips (six prices, two templates). One of 15 digit pairs shared a numeric reading and was flagged. One of 15 word pairs triggered an extra flag, 150 versus 450. The decoded fragment contained no rupee marker. The UI now labels these fragments inconclusive, a post-hoc change that needs new data. These recordings do not isolate a change of voice. The five-voice archive used an abbreviated script without matched repairs. It cannot validate this repair across voices.

## Ranking when time is limited

Use 15 mean-centered cepstral features from 40 mel bands and dynamic time warping. Divide each path cost by total frame count and the geometric mean of each clip's median distance to the other clips in the template. Rank from smallest to largest. Combine the two template ranks by geometric mean. Hybrid prioritizes the number of exact offline transcript matches across the two templates, then sorts by combined acoustic rank. Each column shows how many of the 19 reference pairs appeared in the top 20.

| Condition | Raw combined | Normalized combined | Hybrid |
|---|---:|---:|---:|
| Clean | 15 | 15 | 18 |
| 8 kHz round trip | 15 | 15 | 19 |
| Echo | 14 | 14 | 16 |
| White noise 10 dB | 11 | 11 | 19 |
| White noise 4 dB | 9 | 10 | 15 |

The audio is reused. Noise uses one deterministic seed per clip, echo is a 90 ms copy at 0.46 amplitude, and the phone condition is resampling only. Ground truth proxies stay fixed at the clean readings. No inference about real callers, human comprehension or independent error rates follows. A perfect all-view result may be fragile. Future test: lock this rule, change speakers and templates, and score against blinded listeners. This detector only prioritizes review and cannot approve playback.


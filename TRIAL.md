# Pakka Takes · Do the tens survive speech?

[Run the 108-clip replay](https://moksha-hub.github.io/pakka-takes/check/transfer.html) · [15-second screen recording](https://moksha-hub.github.io/pakka-takes/checkpoint.mp4) · [Measurements](check/transfer.json)

A delivery message says ₹610. Three speech readings return ₹600. The two Kannada texts have cosine similarity 0.977. After spelling the amount, similarity falls to 0.942 while all three readings recover ₹610. A higher similarity score can point to the worse recording.

## Experiment

I used the earlier [round-ten sweep](STRESS.md) to predict that endings 10, 20, 30, 50, 60, 70 and 90 would be vulnerable. Endings 40 and 80 were controls. I fixed [27 new amounts and two new Kannada templates](check/trial-plan.js) before synthesis. Three amounts per ending, one delivery fee and one advance payment per amount, one voice, one take each as digits and words. These numbers were absent as amounts in the earlier published sweeps. They share the earlier number structure. No public preregistration or random population sampling.

Sarvam's latest TTS model generated 108 distinct WAV files at 16 kHz with shubh_hi_ads. I reused the same Saaras transcript for each clip in the upload checker and ran Dictate, the number reader and Prism against the original English intent. I compared the digits and words arms for each scenario. The policy chooses a recorded arm from the script alone, before reading any transcript. It does not get a third generation. This bypasses translation and measures audio verification only.

| Strategy | Scripts changed | Automated passes | Held |
|---|---:|---:|---:|
| Keep digits | 0 | 12/54 | 42 |
| Spell every amount | 54 | 54/54 | 0 |
| Pakka selective spelling | 42 | 54/54 | 0 |

The gain over digits was 77.8 percentage points. All 21 predicted vulnerable amounts improved in both contexts. All six controls passed both ways. Selective spelling tied blanket spelling while avoiding 12 changes. No speed or cost advantage over blanket spelling was measured. The two templates repeat the same amounts, so 54 scenarios are not 54 independent amounts.

Saaras returned a lower hundred in 40 digit cases. Both ₹210 prompts yielded no digit. At the 0.5 threshold Prism alone accepted the advance-payment ₹210 transcript, but the exact check held it. In a separate diagnostic, [Token Factory EmbeddingGemma 2](https://docs.sarvam.ai/api/token-factory/models/embeddinggemma-2) scored the script against the transcript. A descriptive 0.90 cosine cutoff would accept 41 of the 42 held digit cases. This is a comparison against checker decisions, not human labels. Similarity never authorizes playback.

## Scope and next test

The independent offline Kannada IndicConformer transcript contained the exact generated number phrase in 38 of 54 word clips. Exact substring matching penalizes spelling variants. The other 16 need review. No native listener has labeled these clips. Recognition, extraction and synthesis can all introduce errors. The 54 passes are not evidence of perfect human comprehension, production safety or an advantage across languages.

The live rule adds round tens in the 200–990 range for the seven predicted endings to the original six forms. It needs a single matching rupee amount and a supported Kannada marker. Untested combinations remain extrapolations. Every rewritten clip still has to pass verification. Next I would blind native listeners to the amount and compare errors and unnecessary holds across voices.

## Reproduce

Run `node --test check/tests/transfer.test.js` with Node 22 from the repository root. This checks the published decisions offline. Serve with `python -m http.server 8000 --bind 127.0.0.1` and visit /check/transfer.html.

To regenerate in a clean checkout, use your own authorized SARVAM_API_KEY and TTS_MODEL. Calls consume credits. Run `node check/trial-run.mjs --send`, `python trial_similarity.py --send` (requests), then `node check/trial-audit.mjs --send`. For the offline decoder follow [the model setup](REVIEW.md), then run `python trial_decode.py` and `node check/trial-pack.mjs`. Use a new private cache per model and run. Audio, keys and the beta model identifier are excluded.

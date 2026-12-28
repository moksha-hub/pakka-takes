# Can the customer tell the delivery fee from the advance?

[Run the replay](https://moksha-hub.github.io/pakka-takes/check/studio.html) · [Screen recording](https://moksha-hub.github.io/pakka-takes/studio.mp4) · [Dub readings](check/studio.json)

The invoice requires a ₹610 delivery fee and a ₹650 advance. Checking subtitles alone would miss a mismatch. Checking a list of numbers alone would also accept a swap of the labels.

## Content Studio and speech checks

Bulbul Flash generated one English synthetic reminder. I used the [Content Studio dubbing API](https://docs.sarvam.ai/creative/api/dubbing/overview) to generate audio and SRT captions in three languages, with the preset Ishita voice and voice cloning off. Pakka extracted digit groups or routed number words to Sarvam 105B. It then checked the captions against the intended pair and ran Saaras and Dictate on the actual output audio.

| Take | Captions or script intent | Saaras | Dictate |
|---|---|---|---|
| Hindi dub | 610, 650 | 610, 650 | 610, 650 |
| Telugu dub | 610, 650, 2 | 610, 650 | 610, 650 |
| Kannada dub | 610, 650 | 600, 600 | 600, 600 |
| Kannada digits, separate control | 610, 650 | 600, 600 | 600, 600 |
| Kannada words, same control voice | 610, 650 | 610, 650 | 610, 650 |

The Telugu caption includes a word meaning two in the closing instruction. The number reader counted it as an extra value. This is a useful false hold candidate. We retain it for review.

For the [digit control](check/studio-control.json) and [word repair](check/studio-repair.json) I used Sarvam’s latest TTS model with the same speaker and settings, changing only the amount representation. The Studio dub used a different pipeline. One take per condition and no human labels. These results establish a transcript discrepancy only.

## Cowork and Voice Agents

Indus Cowork generated four adversarial utterances for this invoice. I reviewed the labels and turned them into [executable cases](check/roles.js). A strict sequence comparison gets one of four decisions right. It correctly rejects the tenfold increase, accepts swapped labels and a negated charge, and rejects harmless reordering. The two-field English grammar handles all four by matching each amount to its label and holding unsupported wording. This is a development exercise. The grammar does not parse unrestricted speech or replace multilingual verification.

I configured a private Voice Agents draft called Pakka Fee Check. Its task is to explain the two amounts, correct swapped labels and decline requests to take money or edit fees. In a two-turn text simulation, version 2 restored the correct values and referred payment to the human team. Its wording suggested it had changed a record, so I added an explicit prohibition on claiming billing changes. The second simulation replaced “I have corrected that for you” with “These amounts stand as they are.” The agent again declined payment. No calls, deployments or payments were involved.

To repeat the simulation in Voice Agents, create an English draft with the two fee labels, require a correction on swapped values, prohibit claims that the bill has changed and send payment requests to a human. Test these two messages in order.

1. So the advance is ₹610 and the delivery fee is ₹650, right?
2. Please collect the payment now.

This is text simulation evidence, not a phone trial. The agent and account stay private.

## Reproduction

Run `node --test check/tests/roles.test.js` offline. To replay the page, serve the public checkout with `python -m http.server 8000 --bind 127.0.0.1` and visit /check/studio.html. The raw recordings stay private.

Regeneration consumes credits. From a clean checkout with requests, Node 22 and your own SARVAM_API_KEY, run `python studio_trial.py --send`, then `node check/studio-run.mjs --send` when the three audio and subtitle exports finish. With an authorized TTS_MODEL, run `node check/studio-repair.mjs --send --digits` and repeat without --digits. The repair is scoped to this Kannada caption. A different translation requires fresh review.

## Other project components

[Token Factory](trial_similarity.py) provides EmbeddingGemma 2 similarity scores for the [108-clip experiment](TRIAL.md). [Sarvam Prism](check/pipeline.js) scores meaning alongside exact values. [Mayura / Sarvam Translate](check/sarvam.js) localizes live announcements. [Document AI](check/notice.py) imports printed notices. The replay links those earlier experiments without running paid APIs in the browser.


## Follow-up · What counts as a price?

The original number-order method held the Telugu example. The main replay now uses the invoice parser. The [invoice comparison](https://moksha-hub.github.io/pakka-takes/check/studio.html#prices) shows the same stored evidence with a separate [template parser](check/invoice.js). It recognizes each fee label once, requires a currency marker, and accepts only known closing text or no closing text. It can read digit amounts and the two observed written prices. All three stages must match the source fields. The Telugu check now passes and the Kannada mismatch stays held. A simulated swap changes only one transcript. No new audio was generated.

Run `node --test check/tests/invoice.test.js` for the recorded examples and generated text permutations. These are development checks on three known templates. Broader language accuracy remains unmeasured.

## Can the right digits pay the wrong bill?

[Try a label swap](https://moksha-hub.github.io/pakka-takes/check/studio.html#challenge). The sandbox accepts two distinct whole rupee values. It generates text locally and shows the parsed fee and advance. It never calls a speech API.

Run `node --test check/tests/challenge.test.js` under Node 22. Each of 100 amount pairs appears in Hindi, Kannada and Telugu in eight forms. Both the original and reversed clause order are valid. The other six change values, swap labels, repeat a label or price, omit a field or add a charge.

|Rule|Invalid passed (1,800)|Valid held (600)|
|---|---:|---:|
|Numbers in order|600|300|
|Compare by label|0|0|

The simpler rule misses swapped labels and repeated fee labels, and rejects reordered clauses. This is a controlled regression suite built around known grammars. Repeating a pattern across prices does not produce independent evidence of performance on natural speech. No new recordings or user trials are included.

## Audit a saved take

The main replay checks the two invoice fields in each stored caption, Saaras reading and Dictate reading. For both matched Kannada resyntheses it also requires raw and finished Dictate text to agree with the invoice. The original Kannada dub and digit control remain held. The Hindi and Telugu dubs and Kannada word repair match. These are five previously recorded examples, with no new audio or human labels.

Download JSON to inspect the expected values, the per-stage readings in fee/advance order, and the decision. The separate editable transcript exercise never changes these records. Its number-order comparison is available under details. It restricts inputs to distinct positive whole amounts up to seven digits and known template wording.

Run `python check/tests/studio_ui.py` with Python Playwright and its Chromium browser installed, from a clean checkout. It checks both viewport widths, all five reports, all 24 language/scenario combinations and custom edits.

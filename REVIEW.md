# Can two speech recognizers agree on the wrong price?

[Interactive lab](https://moksha-hub.github.io/pakka-takes/check/evidence.html) · [49-second video](https://moksha-hub.github.io/pakka-takes/kannada.mp4) · [Live checker](https://moksha-hub.github.io/pakka-takes/check/)

## Same recording, second recognizer

On 26 December 2026 I replayed the saved Kannada ticket recordings through a separate [Kannada IndicConformer ONNX export](https://huggingface.co/parismitaglobalsolutions/indicconformer-sherpa-onnx/tree/9721eb71eea141fae0982cfcdb9dd2e3d4953c4a/kn). The local CTC decoder received the waveform only. It did not receive the amount, a list of candidates or the Sarvam transcript. It runs offline in the regression study, not in the browser's live decision.

For each combination of Flash or Sarvam’s latest TTS model and normal, fast or 8 kHz settings, the digit script specified 150. On those six recordings Saaras read 100 and the local decoder returned ನೂರು. For the six corresponding word-based retries, Saaras read 150 and the local decoder returned ನೂರ ಐವತ್ತು. The monthly-fee example also deserves review. Both local digit readings contain the Kannada words for 1,200 in place of 1,250.

This is a selected failure set. A separate abbreviated-price test produced fragments, including incomplete number words. Keep those cases unresolved. All 99 local transcripts are in [independent.json](check/independent.json), including 45 stress recordings, 30 voice controls and 24 new reminder clips. No native-speaker labels have been collected. Agreement cannot tell us exactly what a listener hears.

## Preventing the first failure

Six amounts from the prior ticket experiments were selected in advance. We tried them in two new Kannada reminder templates using Flash, one voice and one take per form. Each pair holds the surrounding text fixed.

| Intended | Saaras on digits, both templates | Saaras on words, both templates |
|---:|---:|---:|
|120|100|120|
|150|100|150|
|250|200|250|
|350|300|350|
|450|400|450|
|750|700|750|

[Raw scripts and readings](check/amount.json). This is 0/12 versus 12/12 on targeted cases, not an overall accuracy estimate. The local decoder produced incomplete readings for several of these new pairs. The experiment used fixed Kannada scripts, not the full English translation pipeline.

For a single supported rupee amount followed by a recognized Kannada currency marker, the live checker substitutes a stored spelling **before synthesis**. The script is shown. This step makes no extra model call. Verification still takes network calls. A failed prewritten clip stays on hold. An uploaded recording or a planted error is never rewritten. No claim of zero latency or monetary safety.

## Beyond digits

[70 new synthetic clips](check/review.json) cover ten languages with June and July due dates, a written date, two pickup codes and a paid/unpaid contrast. They use Translate, Flash and Saaras. The lab lets you simulate a changed instruction against the stored transcript. A narrow marker check inspects code width, June versus July and specific payment-status phrases. The browser checker also flags missing or competing currency markers for Kannada rupee prompts. Marker rules were developed with these examples. They do not cover arbitrary dates, names, currencies or negation. A held Gujarati June example preserves 15 but the transcript reads જૂમ instead of જૂન. Investigate the clip before attributing blame.

## Same-case comparison

On the saved [80-case run](check/live.json), compare the intended translated script with Saaras. WER uses lowercase NFC letter, mark and digit tokens with unit-cost word edits, divided by reference length. We counted an error only above the threshold. Prism is the stored cross-language meaning score. Pakka is the original archived decision including Prism. These are descriptive comparisons, not independent judges.

| Hold rule | Planted changes held /40 | Unmodified held /40 |
|---|---:|---:|
| WER > 0% |40|20|
| WER > 10% |40|17|
| WER > 20% |22|10|
| Prism below 0.5 |40|1|
| Original Pakka |40|2|

Unmodified does not guarantee correct speech. Prism held fewer of these cases. No superiority or human false-positive rate is established. The new rules have not been backdated into the archived scores.

## Reproduction and listening

Run node check/compare.mjs and node check/review_score.mjs offline. Fresh API runs require SARVAM_API_KEY and consume credits. Use node check/amount_control.mjs --send or node check/review_control.mjs --send. Use a fresh copy per experiment. With the original WAV folders, place the pinned Kannada export and root tokens.txt in private/independent and run python independent.py. Hashes are checked. Re-synthesis may differ. Public data allows rescoring but excludes recordings, weights and credentials.

The private inventory has 505 distinct WAV file hashes across the project. This includes older Hindi experiments, controls and retries. It is not 505 independent tests of reminders. The first listener panel contains 70 Kannada clips from the amount, stress and voice-control folders. Run python blind.py once per listener. Use offline on the authorized machine, keep keys separate, and ask consenting native speakers to enter heard amounts without seeing scripts or automated readings. Each session randomizes order. Download responses before closing. Run python adjudicate.py first.json second.json with two distinct listener exports. Resolve disagreements separately and leave missing or unclear responses unlabeled. Compare all systems against agreed labels on exactly the same examples before reporting missed errors and false holds.

# Pakka Takes

[**Check a campaign**](https://moksha-hub.github.io/pakka-takes/campaign.html) · Compare up to 5,000 invoice and transcript rows per CSV locally. Try the five-order sample, filter possible swaps and download a repair list. No API key required.

Use separate UTF-8 exports with headers `order_id,language,fee,advance` and `order_id,transcript`. Supply pseudonymous IDs and independent transcripts using the same two-charge templates as the single checker. Re-export corrected transcripts and compare again.

A directed edge connects a mismatched order to the unique invoice whose language and two labeled amounts match its transcript. Closed cycles among unique signatures are flagged for investigation. Equal signatures can hide swaps. No recipient is identified or reassigned. The tool checks supplied text only. Missing and extra orders are held. The repair CSV omits raw transcripts.

Pakka checks prices before a multilingual announcement plays. A reminder can contain the right numbers and still charge the wrong fee.

[**Open the payment checker**](https://moksha-hub.github.io/pakka-takes/) · [Speech lab archive](https://moksha-hub.github.io/pakka-takes/research.html)

Enter whole-rupee delivery and advance amounts, choose Hindi, Kannada or Telugu and expand the expected script to see the supported two-clause format. Record or select a short clip and type what you hear. Download the decision as JSON. A correction produces a new script for a fresh take. No recording is certified by a text match. Manual review runs in your browser. Only the optional speech buttons send data to Sarvam using your own key and credits.

[**Try swapping the charges**](https://moksha-hub.github.io/pakka-takes/check/guard.html) · [Check a recording](https://moksha-hub.github.io/pakka-takes/check/) · [Review protocol and limitations](VALIDATION.md)

**Post-hackathon update.** On 32 simulated cases, the live rules held 24/24 faulty examples and accepted 8/8 valid examples. The [original version](https://github.com/moksha-hub/pakka-takes/tree/6c2df3c) held 11/24 and accepted 8/8. These are deterministic regression tests with simulated model responses. Listener accuracy remains unmeasured.

## Original recording study

[**Try the second opinion**](https://moksha-hub.github.io/pakka-takes/check/review.html) · [Watch the 1 min 53 sec demo](https://moksha-hub.github.io/pakka-takes/pakka-tour.mp4) · [Read the audit](TRIAL.md)

The invoice says ₹320. Saaras and Dictate also say ₹320. IndicConformer reads ₹370. Pakka now flags that disagreement for a listener. Choose **Next case** to see the same ₹50 gap on a different amount. Compare sentences and export the 17 cases still needing review. No sign-in or API key required.

[Open the invoice checker](https://moksha-hub.github.io/pakka-takes/check/studio.html) · [Watch the automated demo](https://moksha-hub.github.io/pakka-takes/invoice-review.mp4) · [Methods and limits](STUDIO.md)

Would you send a reminder if the delivery fee and advance both came back as ₹600? The Kannada Content Studio subtitles say ₹610 and ₹650. Saaras and Dictate returned ₹600 twice. Pakka holds the recording for review. That disagreement alone cannot tell us whether synthesis or recognition caused the error.

### Try it in one minute

1. Open the checker. The saved Kannada dub starts on **HOLD**. Inspect each label and download the JSON audit.
2. Choose **Try Kannada word repair**. The saved resynthesis matches both fields. Compare the digit control, which uses the same TTS voice and settings as the word repair.
3. Open **Check your own transcript**. Choose Swapped labels. The amounts stay in order, yet the bill changes. Reverse both clauses instead and the invoice still matches.
4. Edit the example in Kannada, Telugu or Hindi. In custom mode, changing the expected fee leaves the transcript untouched. Only the displayed templates are supported.

The replay and transcript editor run without a key. To run locally with Python 3, start `python -m http.server 8000 --bind 127.0.0.1` in a clean checkout and open [the local replay](http://127.0.0.1:8000/check/studio.html). Run `node --test check/tests/*.test.js` with Node 22. This replay checks stored API evidence. New synthesis requires separate credentials.

**[Explore price collisions](https://moksha-hub.github.io/pakka-takes/check/collisions.html)** · Why do ₹610 and ₹650 both come back as ₹600? Compare clean and simulated conditions, switch to number words, and inspect a false flag. [Methods and limits](COLLISIONS.md)

**[Start here · Would you play this price?](https://moksha-hub.github.io/pakka-takes/check/transfer.html)** · [15-second recording](https://moksha-hub.github.io/pakka-takes/checkpoint.mp4) · [Experiment and limits](TRIAL.md)

I built Pakka to catch incorrect amounts before a customer hears them. In a Kannada delivery message, ₹610 came back as ₹600 despite 0.977 text similarity. Try **Apply Pakka rewrite**, then inspect the transcripts. In 54 paired scenarios from 27 new amounts, automated audio checks passed 12 digit scripts and 54 selectively rewritten or preserved scripts. Spelling everything also passed 54. Native listening is pending.


**Beta Testers · [Compare 80 matched prompts](https://moksha-hub.github.io/pakka-takes/check/pairs.html)** · No key needed. Start with the Kannada ticket. Compare the first take with the retry, then select either one-sided hold to inspect how the number reader can fail. [Reproduce the counts](check/tests/pairs.test.js) with `node --test check/tests/pairs.test.js`.

[Kannada regression lab](https://moksha-hub.github.io/pakka-takes/check/evidence.html) · [Latest walkthrough](https://moksha-hub.github.io/pakka-takes/kannada.mp4) · [Reproduction, baseline comparison and limitations](REVIEW.md)

Two recognizers returned 100 for six Kannada ticket recordings scripted as 150. Both returned 150 on six corresponding word-based retries. Native listening is pending. The live checker now spells selected Kannada rupee amounts before synthesis and holds a failed rewrite for review. The separate offline recognizer is used in the regression study only.

**Check that spoken audio says the right number before it plays.**

[Open the checker](https://moksha-hub.github.io/pakka-takes/check/). Type an announcement, pick one of ten Indian languages and get PASS or HOLD.

Sarvam Translate writes it, Bulbul speaks it, Saaras and Dictate listen back, Sarvam 105B reads any number words, and Sarvam Prism (on Token Factory) checks that the meaning survived. With your own API key it runs live from your browser; the key is not saved and goes only to api.sarvam.ai. Without a key it replays a recorded 15-ticket run. A PASS covers automated checks only. Selected templates also check code width, a single named month, receipt status, rupee markers and fee labels. Names and arbitrary dates, currencies and negation remain unsupported.

**A discrepancy worth investigating.** In Kannada, `Rs 150` came back from speech as `Rs 100`, and the same happened for 120, 250, 350, 450 and 750. The checker held those clips, rewrote the numbers as words, and all six passed on the second attempt. [Evidence and limits](KANNADA.md).

**Stress-tested.** 240 clips compare Sarvam's latest TTS model with Bulbul v4 Flash across eight kinds of number, emotion tags, phone-quality audio and fast speech. It found a Kannada pattern that drops the tens and a Bengali lakh translation bug. [Results and limits](STRESS.md). Voice options in the checker let you try another model ID and delivery tag with your own key.

**All ten languages at once.** One click checks every language, shows which ones to hold, and offers a CSV report. On live runs, only clips that passed can be downloaded.

**Start from a printed notice.** `python check/notice.py notice.pdf --send` reads a PDF or photo with Sarvam Document AI, lists the lines that contain numbers and prints a link that opens each one in the checker. It runs on your computer with `SARVAM_API_KEY` set, because Document AI does not accept calls from web pages. Compare each line with the document before using it.

Run locally with `python -m http.server 8000 --bind 127.0.0.1` from a fresh clone, then open http://127.0.0.1:8000/check/. Test with `node --test check/tests/*.test.js`, `python check/tests/test_notice.py` and `python check/tests/e2e.py` (needs Playwright and Chromium).

The studies below are the evidence behind it.

## Study 3 · What if every transcript agrees with the wrong recording?

[Open the ticket audit](https://moksha-hub.github.io/pakka-takes/relay.html) · [Watch the 49-second walkthrough](https://moksha-hub.github.io/pakka-takes/audit.mp4) · [Measurements](relay.json)

Select Telugu, leave inventory at 15 and click **Simulate wrong clip**. Every speech reading says 50. The inventory comparison flags the mismatch. Restore the intended clip and inspect the same evidence.

### Five Sarvam products in one check

1. **Sarvam Translate** localizes an English ticket count into Hindi, Telugu, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi and Odia.
2. **Bulbul** generates one 16 kHz WAV per script with Sarvam’s latest TTS model. We hold the requested speaker constant.
3. **Saaras v4** transcribes each clip without the script.
4. **Dictate** returns raw and finished text for that same recording. A degraded response triggers review.
5. **Sarvam 105B** extracts the count from each distinct string without seeing the inventory. The comparison is deterministic. A missing or conflicting value triggers review.

Twenty clean recordings, two per language. All 20 matched the source count. For each record we then paired the original translated script with the other recording’s speech outputs in that language. All 20 simulated swaps were flagged, even though the three speech readings agreed in every swap. Those are related readings of the same audio. They are not three independent votes. These are injected faults in stored results, not observed model failures or live inventory checks.

A single decimal-token parser also got every reading right. The 80 text fields contained only 26 distinct strings and all contained digits. A separate [eight-case English check](reader.json) scored 6/8 with 105B. It missed implicit zero and confused people waiting with tickets available. This is a reason to keep the source inventory separate from a language model. The study says little about longer conversations, natural pronunciation, or real customers.

### Verify and regenerate

Run **python relay_score.py** with only the standard library. The published demo replays stored measurements without API calls. To regenerate in a fresh working copy with the environment described below, use **python relay.py --send --smoke** for one Hindi example, **python relay.py --send** for the full matrix and **python reader.py --send** for the English controls. These requests consume credits. The completed run used 20 translations, 20 speech generations, 20 Saaras calls, 20 Dictate calls and 34 chat completions including controls. Repeated inputs use a content cache. Keep private/ out of version control.


## Earlier studies

[Explore the interactive study](https://moksha-hub.github.io/pakka-takes/) · [49-second video](https://moksha-hub.github.io/pakka-takes/demo.mp4) · [Measurements](results.json) · [Decision rule](PROTOCOL.md)

**Two whispered numbers, one costly ambiguity.** Select Echo and the 20 / 30 whisper cell. The local recognizer reads both as 30 on the first takes. Switch just the recording for 20 and the distinction returns. On clean audio Saaras already got both right. That disagreement is why we surface evidence for a reviewer before blaming a voice.

Built for the Sarvam Year-End Hackathon, Beta Testers track, 25 December 2026. The speech comes from Sarvam’s latest TTS model. This experiment extends an earlier Hindi recognition and channel simulator with expressive minimal pairs, repeated generations, a second recognizer and an interactive order reversal. No account or API calls needed to explore.

## Try your own recordings

[Open the listening room](https://moksha-hub.github.io/pakka-takes/listen.html) and choose two short recordings of the same sentence with different quantities. Hand the device to a listener. The browser randomizes six trials, withholds the expected numbers and lets you export results. Audio stays in browser memory. The export includes expected and heard numbers, so use non-sensitive examples. This is a small listening exercise, not a controlled study.

## Follow-up · Where should the number go?

[Explore the 48-clip study](https://moksha-hub.github.io/pakka-takes/position.html) · [Protocol and analysis](POSITION.md)

Across four stress channels, moving the number inward with the same Hindi words raised IndicConformer pair recovery from 19/32 to 26/32. The motivating 7/60 contrast remained at 6/8. Saaras scored 8/8 on every phrasing on clean and echo audio. Investigate the playback pipeline before attributing errors to synthesis.


## Study 1 · What changed?

64 distinct WAVs. One voice (shubh_hi_ads), four Hindi sentence frames, two numbers per frame, four instructions (plain, whisper, shout, happy), two generations each. A pair passes only when both quantities match. We pick each side separately using clean and downsampled audio. The remaining tests never choose the take.

| Correct pairs / 16 | Take 1 | Take 2 | Start 1, check | Start 2, check |
|---|---:|---:|---:|---:|
| IndicConformer clean, selection |13|14|16|16|
| 8 kHz round trip, selection |13|14|16|16|
| +10 dB white noise |11|14|13|15|
| +4 dB white noise |14|14|14|14|
| 90 ms echo |11|14|12|15|
| +6 dB bursts |11|14|12|14|
| **Four held-out channels / 64** |**47**|**56**|**51**|**58**|
| Saaras v4 clean |16|16|16|16|
| Saaras v4 +4 dB |16|16|16|16|

Three switches in 32 lines starting from take 1. Zero unresolved lines. Simply using take 2 beat that policy. As a follow-up, reversing the order also improved the starting score. Averaging over both orders gives 54.5 vs 51.5 correct pairs out of 64, a 4.69 percentage point difference on this sample. The two orders reuse the same audio.

**Where to investigate.** The 7 / 60 ticket frame accounts for 10 of 13 remaining held-out misses starting from take 1. It confounds number, sentence and word position. Next, rotate numbers across frames and run blind human transcription. No API warnings were returned. A disagreement is a review candidate, not proof of a synthesis defect.

## Reproduce

Python 3.11, standard library only for the published scores. Run from the project root.

    python score.py
    python verify.py
    python -m http.server 8000 --bind 127.0.0.1 --directory site

For local browsing first copy the HTML, JS, CSS and root JSON files into a new site directory, then open http://127.0.0.1:8000. Never serve the private directory.

### Optional fresh study

These steps consume API credits. Use an empty working copy per run and a voice and model your account can access. Set SARVAM_API_KEY and TTS_MODEL privately. Install requirements.txt. Point PROBE_MODELS to the [Hindi IndicConformer files](https://huggingface.co/parismitaglobalsolutions/indicconformer-sherpa-onnx/tree/main/hi) model.int8.onnx and tokens.txt. Review model terms first.

    python study.py gen 64 --send
    python measure.py --send

The first command sends 1,536 Unicode characters to Sarvam TTS. The second sends up to 128 audio files for transcription and overwrites results.json. The local counter is a workload limit, not a billing guarantee. Generated audio is stochastic. Original audio, request IDs and transcripts stay private. The included measurements support rescoring but do not permit independent listening.

All clips are mono 16 kHz WAV. Seeds are shared within frames. The local greedy decoder and Saaras use the same narrow Hindi parser. Null means no unique supported number. A correct token cannot certify an entire sentence or emotion. No listeners, real calls or independent speaker samples. Channel tests share recordings. Results describe this pipeline only.

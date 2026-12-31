# What Pakka verifies

## Can the right numbers mean the wrong thing?

[Try the decision lab](https://moksha-hub.github.io/pakka-takes/check/guard.html). The invoice lists a ₹610 delivery fee and a ₹650 advance. “Advance ₹610, delivery fee ₹650” keeps the sequence while reversing the charges. “Advance ₹650, delivery fee ₹610” changes the sequence while preserving the bill.

The live checker now parses the English source by label and checks each translation and speech reading against that mapping. A single disagreement blocks the take even at high similarity. The specific two-charge rule activates when both “delivery fee” and “advance” appear. Try “The delivery fee is 610 rupees. The advance payment is 650 rupees.” Supported reference amounts are positive whole rupees up to seven digits without grouping. Hindi, Telugu and Kannada readings must fit the [invoice templates](check/invoice.js). Unsupported readings of detected invoice pairs go to review.

Single-price checks also look for missing rupee markers, selected conflicting units, signed prices and common extra-charge wording. A separate check compares individual month names, including all 12 English months with Hindi equivalents. It cannot establish the complete date or work across all inflections. A valid amount with unexpected phrasing may be held. Synonyms for fee labels, other currencies, mixed digit and word amounts, arbitrary negation and names can still escape detection. Similarity or recognizer agreement alone cannot establish what someone heard.

### Reproducible regression check

All 32 [fixtures](check/regressions.js) call runCheck locally. The translator and three speech readings return the same text, similarity is 0.95, and no repair is available. No service or audio is involved. The first 24 examples use eight variations of one bill in three languages. The remaining eight check dates, code width, prices and units in Hindi. The examples target known weaknesses and are correlated development tests.

| Pipeline | Faulty reminders held | Valid reminders accepted |
|---|---:|---:|
| Original 6c2df3c | 11/24 | 8/8 |
| Updated rules | 24/24 | 8/8 |

Use Node 22 and Python 3.11 in a clean checkout. To reproduce the baseline, copy only check/regressions.js into a separate checkout of 6c2df3c and run the same fixture loop there.

    node --input-type=module -e "import {simulate,scenarios} from './check/regressions.js'; for(const pass of [true,false]){const cases=scenarios.filter(x=>x.pass===pass);const results=await Promise.all(cases.map(x=>simulate(x)));console.log(pass,results.filter(x=>x.pass===pass).length,cases.length)}"
    node --test check/tests/*.test.js
    python -m unittest discover -s check/tests
    python check/tests/study_ui.py

The UI test requires Playwright and Chromium. It uses temporary silent WAV files and simulated answers. The [recorded Kannada study](TRIAL.md) is separate.

## Blind listening protocol

The [listener page](https://moksha-hub.github.io/pakka-takes/check/listen.html) is for a facilitator with authorized access to the original WAVs. Audio is deliberately absent from GitHub. Use a clean public checkout if serving locally. Never serve a directory containing private recordings or credentials.

1. Before handing over the device, choose the 108 WAVs in the file picker. It can reveal file names. The browser checks file hashes against the trial manifest, rejects duplicates, randomizes playback order and displays no scripts, target amounts or automated verdicts. No audio is uploaded. This is interface blinding, not protection against a reviewer deliberately looking up the public manifest.
2. Ask two independent Kannada speakers to enter the amount heard or mark it unclear. Use fresh sessions and the same files. Do not show them previous labels. Include automated passes to detect missed errors. Export each completed session before reloading. Partial exports are for record keeping only.
3. Save the exports outside the repository. Run the command below with the actual private paths.

       python check/listener_score.py /path/to/first.json /path/to/second.json

4. Compare concordant numeric answers to the intended amount and each original recording's primary verdict. In the output, wrong_pass counts incorrect amounts the checker passed, and correct_hold counts correct amounts it held. Send unclear and disagreeing cases for independent adjudication. Report coverage and unresolved counts alongside any error rates. A session ID cannot prove listener identity or independence.

5. For disputed clips, select only the WAVs matching the hashes in `adjudicate`. Ask a third listener to review them blind. Supply that export as `--third third.json`. The scorer requires exactly the disputed set and a fresh session. A clip counts only if at least two people gave the same numeric answer. Three different amounts, a single number and two unclear responses, or no clear readings stay unresolved. Never count an unresolved clip as a pass.

No human ratings were collected during this release. These tools prepare that evaluation.

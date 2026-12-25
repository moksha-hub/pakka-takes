## Follow-up plan · 25 December
Use 48 new generations. Cross four contrast pairs with three Hindi ticket announcements and two delivery instructions. Start and middle reuse the same words in a different order. The final position uses a longer paraphrase and is exploratory. One recording per cell. Primary comparison is start versus middle across four stress channels, paired by number and style. Each pair must preserve both values. Saaras separately checks clean and echo. Do not select a best take, tune the parser or reuse the earlier recordings. Report all cells and disagreements, including null parses.

## Results · 48 unique WAV files

| Both quantities recovered | Start | Middle | End, longer wording |
|---|---:|---:|---:|
| Clean /8 | 6 | 6 | 8 |
| 8 kHz round trip /8 | 6 | 7 | 8 |
| +10 dB /8 | 5 | 7 | 7 |
| +4 dB /8 | 5 | 7 | 6 |
| Echo /8 | 3 | 5 | 7 |
| Bursts /8 | 6 | 7 | 8 |
| **Four stress channels /32** | **19** | **26** | **28** |
| Saaras clean /8 | 8 | 8 | 8 |
| Saaras echo /8 | 8 | 8 | 8 |

Compare “सात टिकट आज बचे हैं।” with “आज सात टिकट बचे हैं।” The first places the quantity at the boundary. Moving it inward recovered eight pair comparisons and lost one across all numbers. The change was +3/16 for plain speech and +4/16 for whisper. The 7/60 pair that prompted this study scored 6/8 under both word orders. The improvement came from other numbers. End placement used a longer paraphrase and cannot isolate word order.

The paired changes by contrast were 0, +1, +3, +3. Flipping signs for each of four pair clusters gives a descriptive two-sided p of 0.25 under sign symmetry. With only four contrasts and shared audio this is exploratory. The two recognizers do not show a common clean or echo benefit. No listener claims. Test multiple voices, independent generations and human transcriptions before changing production copy.

Run python position_score.py for offline results. Run python check_data.py for both studies. The four stress channels use the same simulation as study 1 with base seed 21851. The eight values, voice and greedy parser were held constant. Saaras receives audio without the script. The 48 files generated 96 Saaras transcriptions. Only measurements are distributed. To regenerate under the README prerequisites use python position.py --send in a fresh copy. This consumes API credits and writes position.json. Without --send the script requires cached files. Do not mix different model settings in the same private folder.

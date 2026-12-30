"""Compare two complete blind reviews of the same subset. Python 3, no network."""
import argparse
import json
from pathlib import Path

def read(path):
    return json.loads(Path(path).read_text(encoding='utf8'))

def labels(review, known):
    out = {}
    for answer in review['answers']:
        key, amount = answer['sha256'], answer['amount']
        if key not in known or key in out:
            raise ValueError('Unknown or duplicate recording')
        if amount is not None and (type(amount) is not int or not 0 <= amount <= 9999999):
            raise ValueError('Invalid amount')
        out[key] = amount
    if not out or len(out) != review['total']:
        raise ValueError('Incomplete review')
    return out

def score(a, b, trial):
    if not a['listenId'] or not b['listenId'] or a['listenId'] == b['listenId']:
        raise ValueError('Use two independent sessions')
    known = {row['sha256']: row for row in trial}
    left, right = labels(a, known), labels(b, known)
    if left.keys() != right.keys():
        raise ValueError('Review the same recordings')
    result = dict(reviewed=len(left), trial_size=len(known), adjudicate=[],
                  correct_pass=0, correct_hold=0, wrong_pass=0, wrong_hold=0)
    for key, heard in left.items():
        row = known[key]
        if heard is None or heard != right[key]:
            result['adjudicate'].append(key)
            continue
        actual = 'correct' if heard == row['n'] else 'wrong'
        decision = 'pass' if row['verdict']['pass'] else 'hold'
        result[actual + '_' + decision] += 1
    return result

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('first')
    parser.add_argument('second')
    args = parser.parse_args()
    print(json.dumps(score(read(args.first), read(args.second),
                           read(Path(__file__).with_name('transfer.json'))), indent=2))

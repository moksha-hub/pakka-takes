import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from listener_score import score

trial = [dict(sha256=str(i), n=150, verdict={'pass': i % 2 == 0}) for i in range(6)]

def response(who, amounts):
    return dict(listenId=who, total=len(amounts),
                answers=[dict(sha256=str(i), amount=n) for i, n in enumerate(amounts)])

class Review(unittest.TestCase):
    def test_concordance(self):
        first = response('a', [150,150,100,100,None,100])
        second = response('b', [150,150,100,100,None,150])
        second['answers'].reverse()
        self.assertEqual(score(first, second, trial), dict(reviewed=6, trial_size=6,
                         adjudicate=['4','5'], correct_pass=1, correct_hold=1, wrong_pass=1, wrong_hold=1))

    def test_third_vote_requires_two_matching_numbers(self):
        a = response('a', [150, 100, None, None, 150])
        b = response('b', [150, 150, 100, None, 100])
        c = response('c', [150, 100, 150, 200])
        for i, answer in enumerate(c['answers'], 1):
            answer['sha256'] = str(i)
        result = score(a, b, trial, c)
        self.assertEqual(result['adjudicate'], ['3', '4'])
        self.assertEqual(result['correct_pass'], 1)
        self.assertEqual(result['correct_hold'], 1)
        self.assertEqual(result['wrong_pass'], 1)
        for invalid in (dict(c, listenId='a'), response('d', [150]), response('d', [150]*5)):
            with self.assertRaises(ValueError):
                score(a, b, trial, invalid)

    def test_invalid_reviews(self):
        a = response('a', [150, 100])
        for b in [a, response('b', [True,100]), response('b', [150]), response('b', [150,-1])]:
            with self.assertRaises(ValueError):
                score(a, b, trial)
        for key in ('0','absent'):
            b = response('b', [150,100])
            b['answers'][1]['sha256'] = key
            with self.assertRaises(ValueError):
                score(a, b, trial)
        with self.assertRaises(ValueError):
            score(a, dict(response('b', [150,100]), total=3), trial)

if __name__ == '__main__':
    unittest.main()

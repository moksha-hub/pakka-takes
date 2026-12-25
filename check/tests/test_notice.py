import sys
import tempfile
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import notice  # noqa: E402


class Reply:
    def __init__(self, body, status=200):
        self.body, self.status_code = body, status

    def json(self):
        return self.body


class FakeSession:
    def __init__(self, *replies):
        self.replies, self.calls = list(replies), []

    def request(self, method, url, **kwargs):
        self.calls.append((method, url, kwargs))
        return self.replies.pop(0)


def document():
    handle = tempfile.NamedTemporaryFile(suffix=".pdf", delete=False)
    handle.write(b"%PDF-1.4 test")
    handle.close()
    return Path(handle.name)


class NoticeTest(unittest.TestCase):
    def test_submits_polls_and_returns_checkable_lines(self):
        session = FakeSession(
            Reply({"job_id": "job_1"}, 201),
            Reply({"status": "running"}),
            Reply({"status": "completed"}),
            Reply({"result": {"announcements": [
                "Only 15 tickets are left.", "Welcome all.", "Only 15 tickets are left.",
                "x" * 201 + "1", 7,
            ]}}),
        )
        lines = notice.read_notice(document(), "test-key", session, wait=lambda _: None)
        self.assertEqual(lines, ["Only 15 tickets are left."])
        method, url, sent = session.calls[0]
        self.assertEqual((method, url), ("POST", "https://api.sarvam.ai/doc-ai/v1/job/extract"))
        self.assertEqual(sent["headers"], {"api-subscription-key": "test-key"})
        self.assertFalse(sent["allow_redirects"])
        self.assertIn("announcements", sent["data"]["schema"])
        self.assertEqual(session.calls[-1][1], "https://api.sarvam.ai/doc-ai/v1/job/job_1/results")

    def test_reports_a_failed_job_without_leaking_the_key(self):
        session = FakeSession(Reply({"job_id": "j"}, 201), Reply({"status": "failed"}))
        with self.assertRaisesRegex(RuntimeError, "failed"):
            notice.read_notice(document(), "test-key", session, wait=lambda _: None)

    def test_reports_http_errors_and_timeouts(self):
        with self.assertRaisesRegex(RuntimeError, "HTTP 401"):
            notice.read_notice(document(), "k", FakeSession(Reply({}, 401)), wait=lambda _: None)
        stuck = [Reply({"job_id": "j"}, 201)] + [Reply({"status": "running"})] * notice.MAX_POLLS
        with self.assertRaisesRegex(RuntimeError, "Timed out"):
            notice.read_notice(document(), "k", FakeSession(*stuck), wait=lambda _: None)

    def test_rejects_unsupported_files_before_any_request(self):
        session = FakeSession()
        with self.assertRaisesRegex(ValueError, "PDF"):
            notice.read_notice(Path("notes.exe"), "k", session)
        with self.assertRaisesRegex(ValueError, "not found"):
            notice.read_notice(Path("missing.pdf"), "k", session)
        self.assertEqual(session.calls, [])

    def test_builds_a_link_that_prefills_the_checker(self):
        url = notice.checker_link("Seats: 5 & 10?")
        self.assertEqual(parse_qs(urlparse(url).query), {"text": ["Seats: 5 & 10?"]})

    def test_spends_nothing_without_send(self):
        self.assertEqual(notice.main([str(document())]), 2)


if __name__ == "__main__":
    unittest.main()

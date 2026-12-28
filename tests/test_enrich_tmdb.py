import sys
import traceback
from pathlib import Path

import pytest
import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from enrich_tmdb import tmdb_get  # noqa: E402

KEY = "fake-secret-key"


class Session:
    def __init__(self, outcome):
        self.outcome = outcome

    def get(self, url, params, timeout):
        if isinstance(self.outcome, type):
            raise self.outcome(f"failed for {url}?api_key={params['api_key']}")
        return self.outcome


def bad_json():
    response = requests.Response()
    response.status_code = 200
    response._content = b"<html>not json"
    response.url = f"https://example.test/?api_key={KEY}"
    return response


@pytest.mark.parametrize(
    ("outcome", "expected"),
    [
        (requests.ConnectionError, requests.ConnectionError),
        (requests.Timeout, requests.Timeout),
        (bad_json(), requests.JSONDecodeError),
    ],
)
def test_failures_never_carry_the_api_key(outcome, expected):
    with pytest.raises(expected) as info:
        tmdb_get(Session(outcome), KEY, "/movie/1")
    exc = info.value
    assert KEY not in str(exc)
    assert KEY not in "".join(traceback.format_exception(exc))
    assert exc.__cause__ is None
    # the bad-body case keeps the parser error as context; format_exception above shows it is clean
    if isinstance(outcome, type):
        assert exc.__suppress_context__

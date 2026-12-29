"""Behind Railway's proxy the app must see https and the visitor's real IP."""

from flask import url_for

from app import create_app
from app.config import TestConfig
from app.extensions import client_ip

HEADERS = {"X-Forwarded-Proto": "https", "X-Real-IP": "203.0.113.9"}


class _OnRailway(TestConfig):
    BEHIND_RAILWAY_PROXY = True


class _NotOnRailway(TestConfig):
    BEHIND_RAILWAY_PROXY = False


def _seen_by(config):
    app = create_app(config)
    seen = {}

    @app.get("/_probe")
    def probe():
        seen["callback"] = url_for("checkout.callback", ref="r1", _external=True)
        seen["ip"] = client_ip()
        return "ok"

    assert app.test_client().get("/_probe", headers=HEADERS).status_code == 200
    return seen


def test_railway_proxy_headers_are_used_on_railway():
    seen = _seen_by(_OnRailway)
    assert seen["callback"].startswith("https://")
    assert seen["ip"] == "203.0.113.9"


def test_proxy_headers_are_ignored_elsewhere():
    seen = _seen_by(_NotOnRailway)
    assert seen["callback"].startswith("http://")
    assert seen["ip"] == "127.0.0.1"

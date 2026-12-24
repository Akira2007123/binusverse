import gzip
import ssl
import time

import pytest
from conftest import HOST, PUBLIC_IP

from app.ingestion import fetcher
from app.ingestion.fetcher import FetchError

URL = f"https://{HOST}/halaman/"


def get(settings, url=URL):
    return fetcher.get(url, [HOST], settings)


def test_opens_the_checked_address_and_sends_only_a_generic_name(site, settings):
    site.html("/halaman/", "isi")
    response = get(settings)
    assert (response.status, response.media_type, response.body) == (200, "text/html", b"isi")
    assert site.connections == [(PUBLIC_IP, 443)]
    host, _, headers = site.requests[0]
    assert host == HOST
    assert headers["user-agent"] == "campus-knowledge-fetcher/0.1"
    assert "cookie" not in {name.lower() for name in headers}


@pytest.mark.parametrize(
    "url",
    [
        f"http://{HOST}/",
        f"https://{HOST}:8443/",
        f"https://orang@{HOST}/",
        f"https://orang:sandi@{HOST}/",
        f"https://{HOST}.jahat.example/",
        f"https://sub.{HOST}/",
        "https://127.0.0.1/",
        "https://[::1]/",
        "https://2130706433/",
        f"https://{HOST}@127.0.0.1/",
        f"https://127.0.0.1\\@{HOST}/",
        f"https://{HOST}/#bagian",
        f"https://{HOST}/\nHost: lain",
        f"https://{HOST}/a b",
        f"//{HOST}/",
        "file:///etc/passwd",
        "",
    ],
)
def test_refuses_other_addresses_without_connecting(site, settings, url):
    with pytest.raises(FetchError):
        get(settings, url)
    assert site.connections == []


@pytest.mark.parametrize(
    "addresses",
    [
        ["127.0.0.1"],
        ["10.0.0.5"],
        ["172.16.0.1"],
        ["192.168.1.1"],
        ["169.254.169.254"],
        ["100.64.0.1"],
        ["0.0.0.0"],
        ["224.0.0.1"],
        ["255.255.255.255"],
        [PUBLIC_IP, "10.0.0.5"],
    ],
)
def test_refuses_domains_that_point_inside_the_network(site, settings, addresses):
    site.dns[HOST] = addresses
    with pytest.raises(FetchError, match="di dalam jaringan"):
        get(settings)
    assert site.connections == []


def test_a_changing_dns_answer_cannot_get_past_the_check(site, settings, monkeypatch):
    site.html("/halaman/", "isi")
    answers = iter([[PUBLIC_IP], ["127.0.0.1"]])
    monkeypatch.setattr(fetcher, "resolve", lambda host: next(answers))
    get(settings)
    assert site.connections == [(PUBLIC_IP, 443)]
    with pytest.raises(FetchError, match="di dalam jaringan"):
        get(settings)
    assert len(site.connections) == 1


def test_ignores_a_proxy_from_the_environment(site, settings, monkeypatch):
    monkeypatch.setenv("HTTPS_PROXY", "http://127.0.0.1:9")
    site.html("/halaman/", "isi")
    assert get(settings).status == 200
    assert site.connections == [(PUBLIC_IP, 443)]


def test_refuses_an_untrusted_certificate(site, settings, monkeypatch):
    monkeypatch.setattr(fetcher, "ssl_context", ssl.create_default_context)
    with pytest.raises(FetchError, match="tidak bisa dibuka"):
        get(settings)
    assert site.requests == []


def test_does_not_follow_redirects(site, settings):
    site.html("/halaman/", "", status=302, location="https://lain.example/")
    assert get(settings).status == 302
    assert len(site.requests) == 1


@pytest.mark.parametrize("declared", [True, False])
def test_stops_at_the_size_limit(site, settings, declared):
    sent = []

    def endless(output):
        while True:
            output.write(b"x" * 10_000)
            sent.append(10_000)

    if declared:
        site.html("/halaman/", "x" * (settings.max_bytes + 1))
    else:
        site.pages["/halaman/"] = (200, {"content-type": "text/html"}, endless)
    with pytest.raises(FetchError, match="lebih besar"):
        get(settings)


def test_accepts_a_page_exactly_at_the_size_limit(site, settings):
    site.html("/halaman/", "x" * settings.max_bytes)
    assert len(get(settings).body) == settings.max_bytes


def test_refuses_compressed_answers(site, settings):
    bomb = gzip.compress(b"0" * 10_000_000)
    assert len(bomb) < settings.max_bytes
    headers = {"content-type": "text/html", "content-encoding": "gzip"}
    site.pages["/halaman/"] = (200, headers, bomb)
    with pytest.raises(FetchError, match="dikompres"):
        get(settings)


def test_the_time_limit_covers_the_whole_request(site, settings):
    def drip(output):
        while True:
            output.write(b"x")
            time.sleep(0.05)

    site.pages["/halaman/"] = (200, {"content-type": "text/html"}, drip)
    started = time.monotonic()
    with pytest.raises(FetchError, match="tidak selesai"):
        get(settings.model_copy(update={"timeout_seconds": 0.6}))
    assert time.monotonic() - started < 2

import pytest
from conftest import HOST, manifest, source

from app.ingestion.crawler import Crawler
from app.ingestion.fetcher import FetchError
from app.schemas.source import Source

URL = f"https://{HOST}/halaman/"


def fetch(settings, *sources):
    found = manifest(*sources)
    return Crawler(found, settings).fetch(found.sources[0])


def paths(site):
    return [path for _, path, _ in site.requests]


def test_reads_robots_first_and_only_the_registered_page(site, settings, sleeps):
    site.article("/halaman/", '<a href="/lain/">Halaman lain</a>')
    assert fetch(settings).status == 200
    assert paths(site) == ["/robots.txt", "/halaman/"]


def test_waits_between_requests(site, settings, sleeps):
    site.article("/halaman/", "")
    site.article("/kedua/", "")
    found = manifest(source(), source("kedua", "/kedua/"))
    crawler = Crawler(found, settings)
    for item in found.sources:
        crawler.fetch(item)
    assert paths(site) == ["/robots.txt", "/halaman/", "/kedua/"]
    assert len(sleeps) == 2
    assert all(settings.delay_seconds - 1 < pause <= settings.delay_seconds for pause in sleeps)


def test_waits_longer_when_robots_asks(site, settings, sleeps):
    site.robots("User-agent: *\nCrawl-delay: 30\n")
    site.article("/halaman/", "")
    fetch(settings)
    assert 29 < sleeps[0] <= 30


def test_skips_a_site_that_asks_for_a_very_long_pause(site, settings, sleeps):
    site.robots("User-agent: *\nCrawl-delay: 86400\n")
    with pytest.raises(FetchError, match="meminta jeda"):
        fetch(settings)
    assert sleeps == []


def test_respects_robots(site, settings, sleeps):
    with pytest.raises(FetchError, match="melarang"):
        fetch(settings, source(path="/tertutup/a"))
    assert paths(site) == ["/robots.txt"]


@pytest.mark.parametrize(
    ("text", "status", "kind"),
    [
        ("", 500, "text/plain"),
        ("", 403, "text/plain"),
        ("", 302, "text/plain"),
        ("<html></html>", 200, "text/html"),
        ("User-agent: *\nContent-Signal: search=yes, ai-input=no\nAllow: /", 200, "text/plain"),
    ],
)
def test_stops_when_robots_is_unreadable_or_forbids_ai(site, settings, sleeps, text, status, kind):
    site.robots(text, status, kind)
    with pytest.raises(FetchError, match=r"robots\.txt"):
        fetch(settings)
    assert paths(site) == ["/robots.txt"]


@pytest.mark.parametrize(
    "body",
    [
        "\ufeffUser-agent: *\nDisallow: /".encode(),
        "\ufeffContent-Signal: ai-input=no".encode(),
        "User-agent: *\nDisallow: /".encode("utf-16"),
        "User-agent: *\nDisallow: /".encode("utf-16-le"),
        b"\xff\xfe\xfd",
        b"\n" * 50_001,
    ],
)
def test_never_reads_an_odd_robots_file_as_permission(site, settings, sleeps, body):
    site.pages["/robots.txt"] = (200, {"content-type": "text/plain"}, body)
    with pytest.raises(FetchError, match=r"robots\.txt"):
        fetch(settings)
    assert paths(site) == ["/robots.txt"]


def test_a_missing_robots_file_means_no_rules(site, settings, sleeps):
    del site.pages["/robots.txt"]
    site.article("/halaman/", "")
    assert fetch(settings).status == 200


@pytest.mark.parametrize(
    "target",
    [
        "https://lain.example/",
        "https://127.0.0.1/",
        "http://kampus.example/halaman/",
        "/tidak-terdaftar/",
        "/kedua/",
        "/halaman/?a=1",
    ],
)
def test_refuses_redirects_to_other_pages(site, settings, sleeps, target):
    site.html("/halaman/", "", status=301, location=target)
    with pytest.raises(FetchError, match="dialihkan"):
        fetch(settings, source(), source("kedua", "/kedua/", permission="link_only"))
    assert paths(site) == ["/robots.txt", "/halaman/"]


def test_follows_a_redirect_that_only_adds_a_slash(site, settings, sleeps):
    site.html("/halaman", "", status=301, location="/halaman/")
    site.article("/halaman/", "")
    assert fetch(settings, source(path="/halaman")).url == URL


def test_checks_robots_again_after_a_redirect(site, settings, sleeps):
    site.robots("User-agent: *\nDisallow: /halaman/\n")
    site.html("/halaman", "", status=301, location="/halaman/")
    with pytest.raises(FetchError, match="melarang"):
        fetch(settings, source(path="/halaman"))


def test_stops_a_redirect_loop(site, settings, sleeps):
    site.html("/halaman/", "", status=301, location="/halaman/")
    with pytest.raises(FetchError, match="lebih dari 3 kali"):
        fetch(settings)


@pytest.mark.parametrize("status", [401, 403, 404, 429, 500, 204])
def test_refuses_other_statuses(site, settings, sleeps, status):
    site.article("/halaman/", "", status=status)
    with pytest.raises(FetchError):
        fetch(settings)


@pytest.mark.parametrize("kind", ["application/pdf", "image/svg+xml", "application/json", ""])
def test_accepts_only_web_pages(site, settings, sleeps, kind):
    site.pages["/halaman/"] = (200, {"content-type": kind}, b"isi")
    with pytest.raises(FetchError, match="bukan halaman web"):
        fetch(settings)


def test_the_address_is_checked_again_when_fetching(site, settings, sleeps):
    """Walaupun sumbernya dibuat tanpa lewat manifest."""
    other = Source.model_validate(source(url="https://lain.example/"))
    with pytest.raises(FetchError, match="tidak terdaftar"):
        Crawler(manifest(), settings).fetch(other)

from datetime import UTC, date, datetime

import httpx
import pytest
from conftest import WORDS

from app.ingestion.cleaner import clean, plain, without_repeats
from app.ingestion.extractor import extract
from app.ingestion.fetcher import Response


def page(body: str, head: str = "", **headers):
    html = f"<html><head>{head}</head><body>{body}</body></html>".encode()
    found = httpx.Headers({"content-type": "text/html", **headers})
    return extract(Response("https://kampus.example/", 200, found, html, datetime.now(UTC)))


def test_keeps_headings_lists_tables_and_links():
    text = page(
        f"""<nav><a href="/">Beranda</a></nav>
        <main><article><h1>Fasilitas</h1><h2>Ruang belajar</h2><p>{WORDS}</p>
        <ul><li>Perpustakaan di lantai dua</li><li>Laboratorium di lantai tiga</li></ul>
        <table><tr><th>Hari</th><th>Jam</th></tr><tr><td>Senin</td><td>08.00</td></tr></table>
        <p>Baca juga <a href="https://kampus.example/jadwal">jadwal lengkapnya</a> di sana.</p>
        </article></main><footer>Hak cipta 2026</footer>
        <script>var rahasia = "skrip"</script><style>.a {{ color: red }}</style>"""
    ).text
    assert "## Ruang belajar" in text
    assert "- Perpustakaan di lantai dua" in text
    assert "- Laboratorium di lantai tiga" in text
    assert "| Senin | 08.00 |" in text
    assert "[jadwal lengkapnya](https://kampus.example/jadwal)" in text
    for unwanted in ("Beranda", "Hak cipta", "skrip", "color"):
        assert unwanted not in text


def test_keeps_a_list_made_only_of_links():
    names = ["Computer Science", "Film", "Fashion", "Finance", "Accounting", "Management"]
    items = "".join(f'<li><a href="/program/{n}/">{name}</a></li>' for n, name in enumerate(names))
    menu = f"<nav><ul>{items.replace('Film', 'Menu')}</ul></nav>"
    text = page(
        f"""{menu}<article><h1>Program</h1><p>{WORDS}</p><p><strong>Alam Sutera</strong></p>
        <ul><li><strong>S1</strong><ul>{items}</ul></li></ul></article>"""
    ).text
    assert all(f"- {name}" in text for name in names)
    assert "Menu" not in text


def test_drops_text_that_readers_cannot_see():
    found = page(
        f"""<main><article><h1>Judul</h1><p>{WORDS}</p>
        <p style="display: none">titipan satu untuk AI yang membaca halaman ini</p>
        <p hidden>titipan dua untuk AI yang membaca halaman ini</p>
        <div aria-hidden="true"><p style="color:red">titipan tiga untuk AI</p></div>
        <!-- titipan empat untuk AI yang membaca halaman ini -->
        <p style="color: red">Kalimat merah ini terlihat oleh semua pembaca.</p>
        </article></main>"""
    ).text
    assert "titipan" not in found
    assert "Kalimat merah ini terlihat" in found


@pytest.mark.parametrize(
    ("body", "head", "expected"),
    [
        ("<p>Last Updated: 27 November 2026 14:38</p>", "", date(2026, 11, 27)),
        ("<p>Last updated : <b>04 August 2023</b></p>", "", date(2023, 8, 4)),
        ("<p>Terakhir diperbarui 5 Desember 2026</p>", "", date(2026, 12, 5)),
        ("<p>Berdiri 5 Desember 2026</p>", "", None),
        ("<p>Last updated 31 February 2026</p>", "", None),
        ("<p>Last updated 3 Foo 2026</p>", "", None),
        (
            "",
            '<meta property="article:modified_time" content="2026-12-01T09:00:00+07:00">',
            date(2026, 12, 1),
        ),
        (
            "",
            '<meta property="article:modified_time" content="2026-12-20T18:30:00+00:00">',
            date(2026, 12, 21),
        ),
        ("", '<meta property="article:modified_time" content="kemarin">', None),
    ],
)
def test_reads_only_a_date_the_page_states(body, head, expected):
    assert page(body, head).updated_on == expected


def test_notices_when_the_owner_forbids_storing():
    assert page("", '<meta name="ROBOTS" content="NOINDEX, noarchive">').forbidden == {
        "noindex",
        "noarchive",
    }
    assert page("", **{"x-robots-tag": "none"}).forbidden == {"none"}
    assert page("", **{"x-robots-tag": "lain: noindex, max-snippet: 0"}).forbidden == {"noindex"}
    assert page("", '<meta name="robots" content="noai, noimageai">').forbidden == {"noai"}
    allowed = '<meta name="robots" content="index, follow, max-image-preview:none">'
    assert page("", allowed).forbidden == set()


def test_the_title_skips_a_heading_with_only_a_logo():
    logo = '<h1><a href="/"><img src="l.png" alt="Logo"></a></h1>'
    assert page(f"{logo}<h1>Parkir</h1>").title == "Parkir"
    assert page(logo, "<title>Parkir - Kampus</title>").title == "Parkir - Kampus"


def test_an_empty_page_gives_an_empty_result():
    found = page("")
    assert (found.title, found.text) == ("", "")


def test_clean_removes_invisible_characters_and_tracking():
    assert clean("ka\u200bta\u202e \u00a0 dua\x00\r\ntiga  ") == "kata dua\ntiga"
    link = "[a](https://kampus.example/x?utm_source=b&id=3&fbclid=c)"
    assert clean(link) == "[a](https://kampus.example/x?id=3)"
    assert clean("[a](https://kampus.example/x?utm_source=b)") == "[a](https://kampus.example/x)"


def test_drops_repeated_paragraphs_but_not_table_rows_or_short_lines():
    long = "Paragraf yang sama persis. " * 5
    row = f"| {'sel ' * 30}|"
    text = without_repeats(f"{long}\n\n\n\n{long}\n- ya\n- ya\n{row}\n{row}")
    assert text.count("Paragraf yang sama persis") == 5
    assert text.count("- ya") == 2
    assert text.count("| sel") == 2
    assert "\n\n\n" not in text


def test_keeps_the_same_paragraph_under_another_heading():
    hours = (
        "Buka Senin sampai Jumat pukul 07:00 sampai 19:00, dan Sabtu pukul 07:00 sampai 17:00 WIB."
    )
    assert without_repeats(f"## Satu\n{hours}\n\n## Dua\n{hours}").count(hours) == 2


def test_clean_never_changes_sentences():
    text = "Di mana? Lantai 1.\nFood & Beverage\nhttps://kampus.example/?a=1&b=2"
    assert clean(text) == text


def test_plain_text_is_what_people_see():
    text = (
        "## **BINUS** [@Alam\nSutera](https://kampus.example/2024/01/29/) A**0701** m<sup>2</sup>"
    )
    assert plain(text) == "BINUS @Alam Sutera A0701 m2"
    assert plain("| Film | \u2713 |\nhttps://kampus.example/355") == "Film \u2713"

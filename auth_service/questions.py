"""
Pertanyaan yang diketik ke Ariya, untuk /admin/pertanyaan. Dicatat situsnya
(src/server/assistant/record.ts) tanpa akun yang menulisnya.
"""

from psycopg import Cursor

from . import visitor_list
from .database import as_json
from .errors import ApiError
from .messages import ID

# Semua isian selalu dikirim; yang kosong berarti tanpa filter itu.
FIELDS = ("page", "search", "outcome")
# Dijawab AI, dijawab teks menu tanpa AI, dan tidak terjawab.
_OUTCOMES = ("ai", "menu", "none")

# 90 hari dijanjikan di /privasi (src/content/privacy.ts).
PURGE = (
    'DELETE FROM binusverse."AssistantQuestion" WHERE id IN'
    ' (SELECT id FROM binusverse."AssistantQuestion"'
    " WHERE created_at < timezone('UTC', now()) - interval '90 days' LIMIT 200)"
)

# strpos(), bukan LIKE, supaya % dan _ dicari apa adanya.
_MATCHING = """
    FROM binusverse."AssistantQuestion"
    WHERE strpos(lower(question), lower(%(search)s)) > 0
"""


def parse(fields: dict[str, str]) -> dict:
    if fields["outcome"] not in ("", *_OUTCOMES):
        raise ApiError("INVALID_INPUT")
    return {
        "search": visitor_list.text(fields["search"]),
        "outcome": fields["outcome"],
        "size": visitor_list.PAGE_SIZE,
        "skip": visitor_list.skip(fields["page"]),
    }


def find(cursor: Cursor, query: dict) -> dict:
    """`query` dari parse(). `counts` menghitung yang cocok dengan pencariannya, per hasil."""
    cursor.execute("SELECT outcome, count(*)" + _MATCHING + " GROUP BY outcome", query)
    counts = dict.fromkeys(_OUTCOMES, 0) | dict(cursor.fetchall())
    cursor.execute(
        "SELECT id, question, outcome, sources, created_at"
        + _MATCHING
        + " AND (%(outcome)s = '' OR outcome = %(outcome)s)"
        " ORDER BY created_at DESC, id DESC LIMIT %(size)s OFFSET %(skip)s",
        query,
    )
    names = ("id", "question", "outcome", "sources", "createdAt")
    return {
        "total": counts[query["outcome"]] if query["outcome"] else sum(counts.values()),
        "counts": counts,
        "pageSize": query["size"],
        "questions": [as_json(row, names) for row in cursor.fetchall()],
    }


def delete(cursor: Cursor, question_id: str) -> bool:
    if not ID.fullmatch(question_id):
        raise ApiError("INVALID_INPUT")
    cursor.execute('DELETE FROM binusverse."AssistantQuestion" WHERE id = %s', (question_id,))
    return cursor.rowcount > 0

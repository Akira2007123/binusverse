"""Kode galat, sama bentuknya dengan /api/v1. Pesannya umum dan aman ditampilkan."""

from .settings import LOGIN_WINDOW_MINUTES

ERRORS: dict[str, tuple[int, str]] = {
    "INVALID_INPUT": (400, "Isi permintaan tidak sesuai. Muat ulang halaman ini, lalu coba lagi."),
    "INVALID_CODE": (400, "Kodenya salah. Periksa lagi email terbaru dari BINUSVERSE."),
    "CODE_EXPIRED": (400, "Kode ini sudah tidak berlaku. Minta kode baru."),
    "INVALID_CREDENTIALS": (401, "Akun atau kata sandi salah."),
    "SIGNED_OUT": (401, "Sesimu sudah berakhir. Silakan login lagi."),
    "REGISTRATION_CLOSED": (403, "Pendaftaran sedang ditutup."),
    "FORBIDDEN_ORIGIN": (403, "Permintaan harus berasal dari situs BINUSVERSE."),
    "NOT_FOUND": (404, "Alamat ini tidak ada di situs ini."),
    "METHOD_NOT_ALLOWED": (405, "Metode tidak dikenal."),
    "PAYLOAD_TOO_LARGE": (413, "Isi permintaan terlalu besar."),
    "UNSUPPORTED_MEDIA": (415, "Isi permintaan harus berformat JSON."),
    "ACCOUNT_LOCKED": (
        429,
        f"Terlalu banyak percobaan. Coba lagi {LOGIN_WINDOW_MINUTES} menit lagi.",
    ),
    "ACCOUNT_LOCKED_TODAY": (
        429,
        "Terlalu banyak percobaan hari ini. Pakai Lupa kata sandi untuk masuk lagi.",
    ),
    "RATE_LIMITED": (429, "Terlalu banyak permintaan. Coba lagi sebentar lagi."),
    "MAIL_LIMIT": (429, "Terlalu banyak kode diminta. Coba lagi nanti."),
    "MAIL_QUOTA": (429, "Terlalu banyak kode diminta. Coba lagi nanti."),  # jatah seluruh situs
    "MESSAGE_LIMIT": (429, "Pesanmu sudah banyak. Coba kirim lagi nanti."),
    "INTERNAL": (500, "Terjadi kesalahan di server."),
    "DATABASE_UNAVAILABLE": (503, "Layanan akun sedang tidak tersedia."),
    "MAIL_UNAVAILABLE": (503, "Email kode belum bisa dikirim. Coba lagi nanti."),
}


class ApiError(Exception):
    """`field` dan `message` diisi bila satu isian formulir perlu diperbaiki."""

    def __init__(
        self,
        code: str,
        retry_after: int | None = None,
        field: str | None = None,
        message: str | None = None,
    ):
        self.code = code
        self.status, default = ERRORS[code]
        self.message = message or default
        self.retry_after = retry_after
        self.field = field
        super().__init__(code)

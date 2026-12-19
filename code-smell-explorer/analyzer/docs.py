"""Traceability: classes belonging to PBI-16, PBI-17, and PBI-18 in YouthHeal."""

PBI16 = {
    "App\\Http\\Controllers\\Api\\MoodController": "KAN-13 / PBI-16: Endpoint publik log mood anonim + CRUD opsi mood & statistik agregat admin",
    "App\\Models\\MoodOption": "KAN-13 / PBI-16: Model opsi mood (label, emoji, color, is_active, sort_order)",
    "App\\Models\\MoodLog": "KAN-13 / PBI-16: Model log klik mood anonim siswa tanpa user_id",
}

PBI17 = {
    "App\\Http\\Controllers\\Api\\CounselingNoteController": "KAN-14 / PBI-17: CRU catatan rahasia konseling (create, search/read, append-only addendum)",
    "App\\Models\\CounselingNote": "KAN-14 / PBI-17: Model rekam konseling dengan kode CN-XXXXXX & JSON addendums terkunci",
}

PBI18 = {
    "App\\Http\\Controllers\\Api\\CounselingBookingController": "KAN-18 / PBI-18: CRU jadwal booking konseling (pengajuan siswa, lacak, batal, konfirmasi/reschedule staf)",
    "App\\Models\\CounselingBooking": "KAN-18 / PBI-18: Model booking konseling dengan kode BK-XXXXXX dan 4 status alur",
}


def tags_for(fqcn):
    tags = []
    notes = {}
    if fqcn in PBI16:
        tags.append("PBI16")
        notes["PBI16"] = PBI16[fqcn]
    if fqcn in PBI17:
        tags.append("PBI17")
        notes["PBI17"] = PBI17[fqcn]
    if fqcn in PBI18:
        tags.append("PBI18")
        notes["PBI18"] = PBI18[fqcn]
    return tags, notes

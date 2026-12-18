"""Traceability: group analysed YouthHeal Laravel classes by architectural layer and PBI."""

PBI_13 = {
    "app\\http\\controllers\\api\\soalkuiscontroller": "PBI-13: CRUD Soal Kuis Deteksi Bullying (Controller)",
    "app\\models\\soalkuis": "PBI-13: Model SoalKuis & scopeAktif / MIN_AKTIF",
}

PBI_14 = {
    "app\\http\\controllers\\api\\hasilkuiscontroller": "PBI-14: CRUD Riwayat & Statistik Hasil Kuis (Controller)",
    "app\\models\\hasilkuis": "PBI-14: Model HasilKuis & tentukanKategori()",
}

PBI_15 = {
    "app\\http\\controllers\\api\\rekomendasikuiscontroller": "PBI-15: CRUD Pesan Rekomendasi Hasil Kuis (Controller)",
    "app\\models\\rekomendasikuis": "PBI-15: Model RekomendasiKuis & MIN_AKTIF_PER_HASIL",
}


def tags_for(fqcn):
    lower = fqcn.lower()
    tags = []
    notes = {}

    if lower in PBI_13:
        tags.extend(["PBI-RADIT", "PBI-13"])
        notes["PBI-13"] = PBI_13[lower]
        notes["PBI-RADIT"] = PBI_13[lower]
    if lower in PBI_14:
        tags.extend(["PBI-RADIT", "PBI-14"])
        notes["PBI-14"] = PBI_14[lower]
        notes["PBI-RADIT"] = PBI_14[lower]
    if lower in PBI_15:
        tags.extend(["PBI-RADIT", "PBI-15"])
        notes["PBI-15"] = PBI_15[lower]
        notes["PBI-RADIT"] = PBI_15[lower]

    if "\\http\\controllers\\" in lower:
        tags.append("CONTROLLERS")
        notes["CONTROLLERS"] = "API & Web Controller pada backend/app/Http/Controllers"
    elif "\\models\\" in lower:
        tags.append("MODELS")
        notes["MODELS"] = "Eloquent Model pada backend/app/Models"
    else:
        tags.append("SUPPORT")
        notes["SUPPORT"] = "Komponen pendukung pada backend/app"

    return tags, notes

"""Traceability: group analysed YouthHeal Laravel classes by architectural layer."""


def tags_for(fqcn):
    lower = fqcn.lower()
    tags = []
    notes = {}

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

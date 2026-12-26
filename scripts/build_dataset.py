"""
Normalize raw open-data permit extracts into src/data/permits.json.

Sources (public, no API key):
  Chicago  - Building Permits            https://data.cityofchicago.org/d/ydr8-5enu
  New York - DOB NOW: Build Approved Permits  https://data.cityofnewyork.us/d/rbx6-tga4

Raw extracts live in data/raw/ (git-ignored because they contain the names of
private individuals). Only business / institutional names are kept in the
published dataset; personal names are dropped.

Usage:  python3 scripts/build_dataset.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OUT = ROOT / "src" / "data" / "permits.json"

TOTAL = 300
NYC_LIMIT = 140

CHI_AREAS = """Rogers Park|West Ridge|Uptown|Lincoln Square|North Center|Lake View|Lincoln Park|Near North Side|Edison Park|Norwood Park|Jefferson Park|Forest Glen|North Park|Albany Park|Portage Park|Irving Park|Dunning|Montclare|Belmont Cragin|Hermosa|Avondale|Logan Square|Humboldt Park|West Town|Austin|West Garfield Park|East Garfield Park|Near West Side|North Lawndale|South Lawndale|Lower West Side|Loop|Near South Side|Armor Square|Douglas|Oakland|Fuller Park|Grand Boulevard|Kenwood|Washington Park|Hyde Park|Woodlawn|South Shore|Chatham|Avalon Park|South Chicago|Burnside|Calumet Heights|Roseland|Pullman|South Deering|East Side|West Pullman|Riverdale|Hegewisch|Garfield Ridge|Archer Heights|Brighton Park|McKinley Park|Bridgeport|New City|West Elsdon|Gage Park|Clearing|West Lawn|Chicago Lawn|West Englewood|Englewood|Greater Grand Crossing|Ashburn|Auburn Gresham|Beverly|Washington Heights|Mount Greenwood|Morgan Park|O'Hare|Edgewater""".split("|")

BUSINESS = re.compile(
    r"\b(INC|LLC|L\.L\.C|CORP|CORPORATION|CO|COMPANY|LTD|LP|LLP|PLLC|PC|GROUP|ASSOC|ASSOCIATES|"
    r"SERVICES?|SVCS|CONSTRUCTION|CONSTRUCTI|CONTRACTING|CONTRACTORS?|ELECTRIC|ELECTRICAL|PLUMBING|PLBG|"
    r"MECHANICAL|MECH|ROOFING|BUILDERS?|DEVELOPMENT|MANAGEMENT|REALTY|TRUST|PROPERTIES|CITY|SCHOOLS?|"
    r"UNIVERSITY|DEPARTMENT|CONDOMINIUM|ENTERPRISES|SOLAR|CONSULTING|CONSULTANTS|EXPEDITING|ENGINEERING|"
    r"ARCHITECTS?|STUDIO|DESIGN|CHURCH|CHARITIES|HOSPITAL|AUTHORITY|WRECKING|DEMOLITION|CAPITAL|PARTNERS|"
    r"HOLDINGS|BANK|INTERIORS|TECHNOLOGIES|DBA|INCORPORATED|HTG|PIPING|PIPNG|ELEVATOR|SYSTEMS|FIRE|"
    r"REFRIGERATION|MASONRY|TUCKPOINTING|REMODELING|IMPROVEMENT|HOMES|HOUSING|AUTHORITY|INDUSTRIES|SOLUTIONS|ESTATE|VENTURES|FOUNDATION|PARK DISTRICT)\b",
    re.I,
)
JUNK = {"", "PR", "N/A", "NA", "NONE", "NOT APPLICABLE", "-", "OWNER", "SAME", "TBD"}


# Names without a business word that were checked by hand and are organizations, not people.
REVIEWED_ORGS = {
    "BREAKING GROUND", "BRICOLAGEDESIGNS", "BROOKLYN NAVY YARD", "COLLIERS", "C/O COLLIERS INTERNATIONAL REMS",
    "DASNY", "MCR HOTELS", "NYC PARKS & RECREATION", "NYC SCA", "ROSS DRESS FOR LESS",
    "SAINT JOSEPH'S MEDICAL CENTER", "SOLOMON R. GUGGENHEIM MUSEUM", "TJX COMPANIES", "EAST COAST OFFICE SOLUT",
    "HOME STYLE IMPROVEMENTS", "INTERSTATE RESTORATION LL", "QUALITY GENERAL CONSTRUCT",
    "STREAM ROCK CONTSRUCTION", "SUNRUN INSTALLATION SVC", "UNITED STANDARD CONSTRUCT",
}


def is_organization(name):
    """Anything that is not clearly an organization is treated as a person and withheld."""
    return bool(BUSINESS.search(name)) or name.upper() in REVIEWED_ORGS


def clean_company(name):
    if not name:
        return None
    n = re.sub(r"\s+", " ", name).strip().strip("*").strip()
    if n.upper() in JUNK:
        return None
    if not is_organization(n):
        return None  # likely a private individual -> withheld
    return n


def tidy(s):
    s = re.sub(r"\s+", " ", s or "").strip()
    small = {"of", "and", "the", "at", "on", "in", "to", "for", "a"}
    words = []
    for i, w in enumerate(s.lower().split(" ")):
        if i and w in small:
            words.append(w)
        elif re.match(r"^\d+(st|nd|rd|th)$", w):
            words.append(w)
        else:
            words.append(w[:1].upper() + w[1:])
    return " ".join(words)


def role(t):
    t = (t or "").upper()
    if "ELECTRIC" in t:
        return "Electrical Contractor"
    if "ELEVATOR" in t:
        return "Elevator Contractor"
    if "GENERAL" in t or t == "CONTRACTOR" or "TENT" in t:
        return "General Contractor"
    if "MASON" in t:
        return "Masonry Contractor"
    if "PLUMB" in t:
        return "Plumbing Contractor"
    if "WRECK" in t or "DEMOL" in t:
        return "Demolition Contractor"
    if "ARCHITECT" in t or "DESIGN" in t:
        return "Architect / Designer"
    if "ENGINEER" in t:
        return "Engineer"
    if "EXPEDIT" in t or "REPRESENT" in t or "APPLICANT" in t:
        return "Expediter / Applicant"
    if "OWNER" in t:
        return "Owner"
    if "TENANT" in t:
        return "Tenant"
    return tidy(t) or "Other"


def has(desc, *words):
    return any(re.search(r"\b" + w, desc, re.I) for w in words)


def chicago_category(p, desc):
    t = p.get("permit_type", "")
    if "NEW CONSTRUCTION" in t:
        return "New Construction"
    if "ELEVATOR" in t:
        return "Elevator & Vertical Transport"
    if "WRECKING" in t:
        return "Demolition"
    if "EXPRESS" in t:
        if has(desc, "roof", "tuckpoint", "masonry", "facade", "window", "porch"):
            return "Roofing & Envelope"
        if has(desc, "hvac", "furnace", "boiler", "air condition", "mechanical", "rtu"):
            return "Mechanical / HVAC"
        return "Minor Repair (Express)"
    if has(desc, "sprinkler", "fire alarm", "fire suppression"):
        return "Fire Protection"
    return "Renovation & Alteration"


NYC_MAP = {
    "Plumbing": "Plumbing",
    "Structural": "Structural",
    "Mechanical Systems": "Mechanical / HVAC",
    "Sprinklers": "Fire Protection",
    "Standpipe": "Fire Protection",
    "Foundation": "Foundation & Site Work",
    "Earth Work": "Foundation & Site Work",
    "Support of Excavation": "Foundation & Site Work",
    "Solar": "Solar & Energy",
}


def nyc_category(p, desc):
    wt = p.get("work_type", "")
    if wt == "General Construction":
        if has(desc, "new building", "erect", "new \\d+ ?stor", "construct (a )?new"):
            return "New Construction"
        return "Renovation & Alteration"
    return NYC_MAP.get(wt, "Renovation & Alteration")


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def chicago(limit):
    rows = json.loads((RAW / "chicago_raw.json").read_text())
    out = []
    for p in rows:
        desc = re.sub(r"\s+", " ", p.get("work_description", "")).strip()
        companies, withheld = [], 0
        for k in (1, 2, 3):
            raw_name = p.get(f"contact_{k}_name")
            if not raw_name:
                continue
            name = clean_company(raw_name)
            r = role(p.get(f"contact_{k}_type"))
            if name:
                if not any(c["name"] == name for c in companies):
                    companies.append({"name": name, "role": r})
            else:
                withheld += 1
        area_no = p.get("community_area")
        area = CHI_AREAS[int(area_no) - 1] if area_no and area_no.isdigit() and 0 < int(area_no) <= 77 else "Unknown"
        addr = tidy(" ".join(x for x in [p.get("street_number"), p.get("street_direction"), p.get("street_name")] if x))
        out.append({
            "id": f"CHI-{p['permit_']}",
            "permitNumber": p["permit_"],
            "city": "Chicago",
            "area": area,
            "address": addr,
            "category": chicago_category(p, desc),
            "rawType": tidy(p.get("permit_type", "").replace("PERMIT - ", "").replace("PERMIT – ", "")),
            "description": desc,
            "issuedDate": p["issue_date"][:10],
            "appliedDate": (p.get("application_start_date") or "")[:10] or None,
            "status": "Issued",
            "reportedCost": num(p.get("reported_cost")),
            "lat": num(p.get("latitude")),
            "lng": num(p.get("longitude")),
            "companies": companies,
            "contactsWithheld": withheld,
            "sourceUrl": f"https://data.cityofchicago.org/resource/ydr8-5enu.json?permit_={p['permit_']}",
            "datasetUrl": "https://data.cityofchicago.org/d/ydr8-5enu",
        })
    # keep a balanced, recent slice: prioritize rarer categories so the demo has variety
    pri = {"New Construction": 0, "Elevator & Vertical Transport": 0, "Demolition": 0, "Mechanical / HVAC": 0, "Fire Protection": 0}
    out.sort(key=lambda r: (pri.get(r["category"], 1), r["issuedDate"]), reverse=False)
    keep = [r for r in out if r["category"] in pri]
    rest = sorted([r for r in out if r["category"] not in pri], key=lambda r: r["issuedDate"], reverse=True)
    return (keep + rest)[:limit]


def nyc():
    rows = json.loads((RAW / "nyc_raw.json").read_text())
    out, seen = [], set()
    for p in rows:
        if p.get("work_type") in ("Curb Cut", "Suspended Scaffold"):
            continue
        if p["work_permit"] in seen:  # the source repeats some permits across rows
            continue
        seen.add(p["work_permit"])
        desc = re.sub(r"\s+", " ", p.get("job_description", "")).strip()
        companies, withheld = [], 0
        for field, r in (("owner_business_name", "Owner"), ("applicant_business_name", "Permittee / Contractor"),
                         ("filing_representative_business_name", "Expediter / Applicant")):
            raw_name = (p.get(field) or "").strip()
            if not raw_name or raw_name.upper() in JUNK:
                continue
            name = re.sub(r"\s+", " ", raw_name).strip("* ")
            # business-name fields sometimes hold a person's name instead
            if not is_organization(name):
                withheld += 1
                continue
            if not any(c["name"].upper() == name.upper() for c in companies):
                companies.append({"name": name, "role": r})
        borough = tidy(p.get("borough", ""))
        out.append({
            "id": f"NYC-{p['work_permit']}",
            "permitNumber": p["work_permit"],
            "city": "New York",
            "area": borough,
            "neighborhood": p.get("nta"),
            "address": tidy(f"{p.get('house_no', '')} {p.get('street_name', '')}"),
            "category": nyc_category(p, desc),
            "rawType": p.get("work_type"),
            "description": desc,
            "issuedDate": p["issued_date"][:10],
            "appliedDate": (p.get("approved_date") or "")[:10] or None,
            "status": "Signed Off" if p.get("permit_status") == "Signed-off" else "Issued",
            "reportedCost": num(p.get("estimated_job_costs")),
            "lat": num(p.get("latitude")),
            "lng": num(p.get("longitude")),
            "floors": p.get("work_on_floor"),
            "companies": companies,
            "contactsWithheld": withheld,
            "sourceUrl": f"https://data.cityofnewyork.us/resource/rbx6-tga4.json?work_permit={p['work_permit']}",
            "datasetUrl": "https://data.cityofnewyork.us/d/rbx6-tga4",
        })
    return out[:NYC_LIMIT]


def main():
    ny = nyc()
    records = chicago(TOTAL - len(ny)) + ny
    assert len({r["id"] for r in records}) == len(records), "duplicate ids"
    records.sort(key=lambda r: r["issuedDate"], reverse=True)
    meta = {
        "generatedFrom": "Official municipal open-data portals (Socrata SODA API)",
        "extractedOn": "2026-10-17",
        "sources": [
            {"city": "Chicago", "name": "Building Permits", "url": "https://data.cityofchicago.org/d/ydr8-5enu"},
            {"city": "New York", "name": "DOB NOW: Build – Approved Permits", "url": "https://data.cityofnewyork.us/d/rbx6-tga4"},
        ],
        "count": len(records),
    }
    OUT.write_text(json.dumps({"meta": meta, "records": records}, indent=1))
    from collections import Counter
    print(len(records), Counter(r["category"] for r in records))
    print(Counter(r["city"] for r in records))
    print("companies:", sum(len(r["companies"]) for r in records))


if __name__ == "__main__":
    main()

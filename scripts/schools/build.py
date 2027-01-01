# Builds workers/core/schools-data.ts: every school, college, madrasah and technical institute of Bangladesh with an EIIN.
#   python -I scripts/schools/build.py <list.csv> <list.db>
# Sources, both copies of the BANBEIS institution list under the MIT licence:
#   github.com/Monokayser/bangladesh-education-dashboard  data/processed/edu_institutes_cleaned.csv
#   github.com/Rifat770-coder/Multi-Tool-AI-Agent-for-Bangladesh  data/institutions.db (fills in what the first one lacks)
# Only name, place and type are kept: no phone numbers.
import collections, csv, os, re, sqlite3, sys

DIST = {"BARISAL": "Barishal", "BRAHAMANBARIA": "Brahmanbaria", "COXS BAZAR": "Cox's Bazar", "CUMILLA": "Comilla", "COMILLA": "Comilla", "CHITTAGONG": "Chattogram", "JESSORE": "Jashore", "BOGRA": "Bogura",
        "MAULVIBAZAR": "Moulvibazar", "NAWABGANJ": "Chapainawabganj", "CHAPAI NAWABGANJ": "Chapainawabganj", "NETRAKONA": "Netrokona", "NORAIL": "Narail", "KHAGRACHARI": "Khagrachhari", "JHALOKATHI": "Jhalokati", "LAXMIPUR": "Lakshmipur"}
TYPOS = {"COLLGE": "COLLEGE", "COLELGE": "COLLEGE", "COLLEG": "COLLEGE", "COLLAGE": "COLLEGE", "COLLEGEATE": "COLLEGIATE", "SCHOL": "SCHOOL", "SHOOL": "SCHOOL", "SCHOOOL": "SCHOOL", "SCOOL": "SCHOOL", "SECODARY": "SECONDARY", "SECONDERY": "SECONDARY", "SECONDRY": "SECONDARY", "UNIVERSITI": "UNIVERSITY",
         "TECNOLOGY": "TECHNOLOGY", "INSTITUE": "INSTITUTE", "JUUNIOR": "JUNIOR", "JUNIR": "JUNIOR", "MEMORIYAL": "MEMORIAL", "HIGHT": "HIGH", "HIGHSCHOOL": "HIGH SCHOOL", "POLITECNIC": "POLYTECHNIC", "SCHIENCE": "SCIENCE"}
SMALL = {"and", "of", "the", "o"}
KEEP = {"BGB", "BAF", "BNCC", "CUET", "KUET", "RUET", "BUET", "UCEP", "BCIC", "BCSIR", "WDB", "PDB", "TTC", "SOS", "BIAM", "BEPZA", "BAU", "BRRI", "BARI", "BTRI", "BKSP", "BRAC", "BADC", "BISF", "BTCL", "BIM", "BWDB", "MC", "AK", "RK", "SK", "KG", "HSC", "SSC", "BM", "II", "III", "IV"}

def title(s):
    def one(w):
        if w in KEEP or re.fullmatch(r"([A-Z]{1,2}\.)+[A-Z]{0,2}\.?,?", w): return w
        if re.fullmatch(r"[B-DF-HJ-NP-TV-XZ]{2,5}[,.]?", w) and w.strip(",.") not in {"MD", "GOVT", "ST", "DR", "MST", "MR", "SCHL", "PVT"}: return w
        if w.lower() in SMALL: return w.lower()
        return "".join(p[:1].upper() + p[1:].lower() if p[:1].isalpha() else p for p in re.split(r"([-(/,.&])", w))
    s = " ".join(one(w) for w in s.split(" "))
    return s[:1].upper() + s[1:]

def clean(s):
    s = (s or "").upper().replace("’", "'").replace("`", "'").replace("|", " ").replace("\\", " ").replace("$", "S").replace("¿", "O")
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"\s*,\s*", ", ", s)
    s = re.sub(r"\(\s*", " (", s); s = re.sub(r"\s*\)", ")", s)
    s = re.sub(r"(?<=\d)(ST|ND|RD|TH|NO)\b\.?", lambda m: " No." if m[1] == "NO" else m[1].lower(), s)
    s = re.sub(r"(?<=[A-Z]{3})\.(?=[A-Z]{2})", ". ", s)
    s = re.sub(r"[A-Z]+", lambda m: TYPOS.get(m[0], m[0]), s)
    return re.sub(r"\s+", " ", s).strip(" .,-")

def thana(s):
    s = clean(s)
    s = re.sub(r"\s+(UPAZILA|UPAZIL|UPAZI|UPAZ|UPA|UP)$", "", s)
    return title(s)

def kind(t, name, level):
    t, level = t.upper(), (level or "").upper().strip()
    if "MADRASH" in t: return "m"
    if t.startswith("TECHNICAL"):
        return None if re.search(r"BASIC|ONE YEAR|NURS|HEALTH|TRAINING|OTHER|MASTERS|SKILFUL", level) or not level else "t"
    if t in ("SCHOOL & COLLEGE", "SCHOOL AND COLLEGE"): return "b"
    if t == "COLLEGE": return "b" if "SCHOOL" in name else "c"
    if t == "SCHOOL": return "s"
    return None  # universities, teacher training, professional bodies

def short(n, d, t):
    """Drops the place written after the name: the list shows it beside the name anyway."""
    places = {clean(d), clean(t), clean(t).replace(" SADAR", ""), clean(t) + " SADAR", d.upper(), DIST.get(clean(d), d).upper()}
    while ", " in n and n.rsplit(", ", 1)[1].strip(" .") in places and len(n.rsplit(", ", 1)[0].split()) > 1: n = n.rsplit(", ", 1)[0]
    w = n.split()
    return " ".join(w[:-1]) if len(w) > 3 and w[-1] == w[0] and w[-1] in places else n

csv_path, db_path = sys.argv[1:3]
rows = {}
c = sqlite3.connect(db_path); c.row_factory = sqlite3.Row
for r in c.execute("SELECT * FROM institutions"):
    n = clean(r["institute_name"]); rows[r["eiin"].strip()] = (r["district"], r["thana"], n, kind(r["institute_type"], n, r["education_level"]))
for r in csv.DictReader(open(csv_path, encoding="utf-8-sig")):
    n = clean(r["INSTITUTE NAME"]); rows[r["EIIN"].strip()] = (r["DISTRICT"], r["UPAZILA/THANA"], n, kind(r["INSTITUTE TYPE"], n, r["INSTITUTE LEVEL"]))

tree = collections.defaultdict(lambda: collections.defaultdict(list)); count = collections.Counter()
for eiin, (d, t, n, k) in rows.items():
    if not k or len(n) < 3 or not eiin.isdigit(): continue
    d = clean(d)
    tree[DIST.get(d, title(d))][thana(t)].append((short(n, d, thana(t).upper()), eiin, k)); count[k] += 1
assert len(tree) == 64, sorted(tree)
out = []
for d in sorted(tree):
    out.append("#" + d)
    for t in sorted(tree[d]):
        out.append("@" + t)
        out += [f"{e}{k}{title(n)}" for n, e, k in sorted(tree[d][t])]
body = "\n".join(out)
assert "`" not in body and "\\" not in body and "${" not in body, "needs escaping"
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../workers/core/schools-data.ts")
with open(path, "w", encoding="utf-8", newline="\n") as f:
    f.write("// Made by scripts/schools/build.py, never by hand. #district, @upazila, then EIIN + kind (s school, c college, b both, m madrasah, t technical) + name.\n// prettier-ignore\nexport const SCHOOLS = `" + body + "`;\n")
print(sum(count.values()), dict(count), os.path.getsize(path))

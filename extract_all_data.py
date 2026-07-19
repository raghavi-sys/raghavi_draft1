"""
extract_all_data.py
Parses college Excel & DOCX files into structured JSON files for the
SCE Fresher Hub Next.js application.

Run:  .\\venv\\Scripts\\python.exe extract_all_data.py
"""

import os, json, re, sys
import pandas as pd
import docx

# Force UTF-8 output on Windows
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

DOWNLOADS = r"C:\Users\nvpra\Downloads"
DATA_DIR   = os.path.join(os.path.dirname(__file__), "lib", "data")
os.makedirs(DATA_DIR, exist_ok=True)

# ─── Helper ─────────────────────────────────────────────────────────────────

def save_json(name, data):
    path = os.path.join(DATA_DIR, name)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2, default=str)
    print(f"  OK {name}  ({len(data)} records)")


# ─── 1. Faculty ──────────────────────────────────────────────────────────────

def extract_faculty():
    print("\n[1] Faculty Details")
    path = os.path.join(DOWNLOADS, "saranathan_faculty_details.xlsx")
    df = pd.read_excel(path, sheet_name="Faculty Details")
    df.columns = [c.strip() for c in df.columns]

    records = []
    for _, row in df.iterrows():
        records.append({
            "department":   str(row.get("Department",   "")).strip(),
            "block":        str(row.get("Block",         "")).strip(),
            "staff_room":   str(row.get("Staff Room No", "")).strip(),
            "name":         str(row.get("Name",          "")).strip(),
            "designation":  str(row.get("Designation",   "")).strip(),
            "qualification":str(row.get("Qualification", "")).strip(),
            "email":        str(row.get("Email",         "")).strip().lower(),
            "profile_link": str(row.get("Profile Link",  "")).strip(),
        })

    # Filter empty rows
    records = [r for r in records if r["name"] and r["name"] != "nan"]
    save_json("faculty.json", records)


# ─── 2. Students ─────────────────────────────────────────────────────────────

def extract_students():
    print("\n[2] Student Details")
    path = os.path.join(DOWNLOADS, "saranathan_student_details.xlsx")
    df = pd.read_excel(path, sheet_name="Students List")
    df.columns = [c.strip() for c in df.columns]

    records = []
    for _, row in df.iterrows():
        batch = str(row.get("Batch Number", "")).strip()
        name  = str(row.get("Name",         "")).strip()
        dob   = str(row.get("DOB",          "")).strip()
        if not batch or batch == "nan" or not name or name == "nan":
            continue

        # Normalise DOB to DD-MM-YYYY
        dob_norm = dob
        # Handle pandas Timestamp (Excel date cell)
        if re.match(r"\d{4}-\d{2}-\d{2}", dob):            # YYYY-MM-DD
            parts = dob.split("-")
            dob_norm = f"{parts[2]}-{parts[1]}-{parts[0]}"

        records.append({
            "batch_number":   batch,
            "name":           name,
            "father_name":    str(row.get("Fname",                   "")).strip(),
            "dob":            dob_norm,   # DD-MM-YYYY → used as password
            "branch":         str(row.get("Branch",                  "")).strip(),
            "section":        str(row.get("Section",                 "")).strip(),
            "quota":          str(row.get("Quota",                   "")).strip(),
            "gender":         str(row.get("Gender",                  "")).strip(),
            "boarding_point": str(row.get("Boarding Point/Hostel",   "")).strip(),
            # Derived email: <batch>@saranathan.ac.in
            "email": f"{batch}@saranathan.ac.in",
        })

    save_json("students.json", records)


# ─── 3. Bus Routes ───────────────────────────────────────────────────────────

def extract_bus():
    print("\n[3] Bus Routes")
    path = os.path.join(DOWNLOADS, "bus info.docx")
    doc  = docx.Document(path)

    routes = []
    for table in doc.tables:
        rows = table.rows
        # Skip header row
        for row in rows[1:]:
            cells = [c.text.strip() for c in row.cells]
            if len(cells) < 4:
                continue
            sno, code, boarding_point, fare = cells[:4]
            if not boarding_point or boarding_point == "Boarding Point":
                continue
            routes.append({
                "sno":            sno,
                "route_code":     code,
                "boarding_point": boarding_point,
                "bus_fare_inr":   fare,
            })

    save_json("bus_routes.json", routes)


# ─── 4. Stationery ───────────────────────────────────────────────────────────

def extract_stationery():
    print("\n[4] Stationery")
    path = os.path.join(DOWNLOADS, "stationary (1).docx")
    doc  = docx.Document(path)

    items = []
    for table in doc.tables:
        rows = table.rows
        if len(rows) < 2:
            continue
        # First row is the header
        headers = [c.text.strip() for c in rows[0].cells]
        for row in rows:
            cells = [c.text.strip() for c in row.cells]
            if cells == headers:
                continue            # skip header row repetitions
            item = {}
            for i, h in enumerate(headers):
                item[h] = cells[i] if i < len(cells) else ""
            if any(item.values()):
                items.append(item)

    # Attempt a more semantic parse since we know the structure:
    # Columns roughly: Type/Name | Description | Price1 | Price2 | Stock
    semantic = []
    for table in doc.tables:
        rows = table.rows
        for i, row in enumerate(rows):
            cells = [c.text.strip() for c in row.cells]
            if len(cells) < 5:
                continue
            # The first row is actually a data row too (notebook / 60 pages…)
            semantic.append({
                "category":    cells[0],
                "description": cells[1],
                "price_a":     cells[2],
                "price_b":     cells[3],
                "stock":       cells[4],
            })

    save_json("stationery.json", semantic if semantic else items)


# ─── Main ────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("=== SCE Fresher Hub – Data Extraction ===")
    extract_faculty()
    extract_students()
    extract_bus()
    extract_stationery()
    print("\nDONE - All data files written to lib/data/")

"""Cek data CSV, hitung temuan utama, lalu tulis data/data.js untuk dashboard.

Jalankan dari folder proyek: python scripts/build_data.py
Hanya memakai pustaka bawaan Python.
"""
import csv
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
NAMES = ["kabkota", "tren", "triwulan", "rilis", "kelompok"]
YEARS = range(2020, 2026)


def convert(value):
    """Ubah teks jadi angka kalau bisa; sel kosong jadi None."""
    if value == "":
        return None
    try:
        number = float(value)
    except ValueError:
        return value
    return int(number) if number.is_integer() else number


def load(name):
    with open(DATA / f"{name}.csv", encoding="utf-8", newline="") as f:
        return [{k: convert(v) for k, v in row.items()} for row in csv.DictReader(f)]


def check(data):
    """Hentikan proses kalau ada data yang tidak masuk akal."""
    regions = data["kabkota"]
    assert len({r["daerah"] for r in regions}) == 38, "Harus ada 38 daerah"
    for r in regions:
        for y in YEARS:
            assert 0 < r[f"t{y}"] < 20, f"Angka aneh: {r['daerah']} {y}"
    release = {r["id"]: r for r in data["rilis"]}
    for column in ("agu2025", "agu2026"):
        total = sum(release[k][column] for k in ("penuh", "paruh", "setengah"))
        assert abs(total - 100) < 0.02, f"Pembagian jam kerja {column} tidak 100%"
    for key in ("tpt", "setengah", "paruh", "penuh", "formal"):
        r = release[key]
        assert abs(r["agu2026"] - r["agu2025"] - r["ubah"]) < 0.001, f"Selisih {key} tidak cocok"


def summary(data):
    regions = data["kabkota"]
    up = [r["daerah"] for r in regions if r["t2025"] > r["t2024"]]
    down = sum(r["t2025"] < r["t2024"] for r in regions)
    top = sorted(regions, key=lambda r: -r["t2025"])[:3]
    release = {r["id"]: r for r in data["rilis"]}
    now = release["bekerja"]["agu2026"] * 1000
    before = now - release["bekerja"]["ubah"]
    extra = (release["setengah"]["agu2026"] * now - release["setengah"]["agu2025"] * before) / 100
    print(f"Daerah turun 2024-2025: {down}, naik: {len(up)} ({', '.join(up)})")
    print("Tertinggi 2025:", ", ".join(f"{r['daerah']} {r['t2025']}%" for r in top))
    print(f"Perkiraan tambahan setengah menganggur: {extra:.0f} ribu orang")


def main():
    data = {name: load(name) for name in NAMES}
    check(data)
    summary(data)
    text = json.dumps(data, ensure_ascii=False, indent=1)
    (DATA / "data.js").write_text(f"// Dibuat otomatis oleh scripts/build_data.py\nwindow.DATA = {text};\n", encoding="utf-8")
    print("Selesai: data/data.js")


if __name__ == "__main__":
    main()

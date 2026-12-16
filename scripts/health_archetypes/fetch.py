"""Download country health-system indicators from the World Bank API (WDI).

Most of these series are published by WHO and mirrored in WDI, which has one
stable, key-free API. Output: data/health_archetypes/raw.csv (long format) and
countries.csv (region and income group, used later as "pseudo-labels").

Usage:
    python scripts/health_archetypes/fetch.py
"""
from __future__ import annotations

import time
from pathlib import Path

import pandas as pd
import requests

API = "https://api.worldbank.org/v2"
YEARS = "2012:2023"
OUT = Path(__file__).resolve().parents[2] / "data" / "health_archetypes"

# code -> (short name, label, log-transform before clustering?)
INDICATORS: dict[str, tuple[str, str, bool]] = {
    "SP.DYN.LE00.IN":    ("life_exp",      "Life expectancy (years)", False),
    "SH.DYN.MORT":       ("u5_mort",       "Under-5 deaths per 1,000 births", True),
    "SH.STA.MMRT":       ("mat_mort",      "Maternal deaths per 100,000 births", True),
    "SH.XPD.CHEX.PC.CD": ("spend_pc",      "Health spending per person (US$)", True),
    "SH.XPD.OOPC.CH.ZS": ("out_of_pocket", "Out-of-pocket share of health spending (%)", False),
    "SH.XPD.EHEX.CH.ZS": ("external",      "Donor (external) share of health spending (%)", True),
    "SH.MED.PHYS.ZS":    ("physicians",    "Physicians per 1,000 people", True),
    "SH.MED.NUMW.P3":    ("nurses",        "Nurses and midwives per 1,000 people", True),
    "SH.IMM.MEAS":       ("measles_vax",   "Measles immunization, 12-23 months (%)", False),
    "SH.STA.BASS.ZS":    ("sanitation",    "Basic sanitation access (%)", False),
    "SH.TBS.INCD":       ("tb_incidence",  "TB cases per 100,000 people", True),
}


def get_json(url: str, params: dict) -> list:
    for attempt in range(4):
        try:
            r = requests.get(url, params=params, timeout=60)
            r.raise_for_status()
            return r.json()
        except (requests.RequestException, ValueError):
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
    return []


def fetch_indicator(code: str) -> pd.DataFrame:
    rows, page, pages = [], 1, 1
    while page <= pages:
        meta, data = get_json(f"{API}/country/all/indicator/{code}",
                              {"format": "json", "date": YEARS, "per_page": 20000, "page": page})
        pages = meta["pages"]
        rows += [{"iso3": d["countryiso3code"], "year": int(d["date"]), "indicator": code, "value": d["value"]}
                 for d in data or [] if d["value"] is not None and d["countryiso3code"]]
        page += 1
    return pd.DataFrame(rows)


def fetch_countries() -> pd.DataFrame:
    meta, data = get_json(f"{API}/country", {"format": "json", "per_page": 400})
    rows = [{"iso3": c["id"], "name": c["name"], "region": c["region"]["value"],
             "income": c["incomeLevel"]["value"]}
            for c in data if c["region"]["value"] != "Aggregates"]  # drop "World", "Sub-Saharan Africa", ...
    return pd.DataFrame(rows)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    countries = fetch_countries()
    countries.to_csv(OUT / "countries.csv", index=False)
    frames = []
    for code, (short, _, _) in INDICATORS.items():
        df = fetch_indicator(code)
        print(f"{short:14s} {len(df):6d} rows")
        frames.append(df)
    raw = pd.concat(frames)
    raw = raw[raw.iso3.isin(countries.iso3)]
    raw.to_csv(OUT / "raw.csv", index=False)
    print(f"saved {len(raw)} rows for {raw.iso3.nunique()} countries to {OUT}")


if __name__ == "__main__":
    main()

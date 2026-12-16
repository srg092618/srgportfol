"""Pipeline tests on synthetic data (no network). Run: python -m pytest tests"""
import numpy as np
import pandas as pd

from scripts.health_archetypes.cluster import run
from scripts.health_archetypes.fetch import INDICATORS

# three made-up archetypes: low, middle and high capacity health systems
CENTERS = {
    "low":  dict(life_exp=60, u5_mort=90, mat_mort=500, spend_pc=40, out_of_pocket=40, external=30,
                 physicians=0.1, nurses=0.5, measles_vax=65, sanitation=30, tb_incidence=300),
    "mid":  dict(life_exp=72, u5_mort=25, mat_mort=80, spend_pc=350, out_of_pocket=35, external=3,
                 physicians=1.5, nurses=3, measles_vax=90, sanitation=80, tb_incidence=60),
    "high": dict(life_exp=82, u5_mort=4, mat_mort=6, spend_pc=5000, out_of_pocket=15, external=0.05,
                 physicians=3.5, nurses=10, measles_vax=96, sanitation=99, tb_incidence=6),
}
CODE = {v[0]: c for c, v in INDICATORS.items()}


def synthetic(n=25, seed=0):
    rng = np.random.default_rng(seed)
    rows, countries = [], []
    for g, (name, center) in enumerate(CENTERS.items()):
        for i in range(n):
            iso = f"{name[:1].upper()}{i:02d}"
            countries.append(dict(iso3=iso, name=iso, region=f"R{i % 3}", income=name))
            for key, mu in center.items():
                val = mu * rng.lognormal(0, 0.12)
                if rng.random() < 0.05:  # a few gaps to exercise imputation
                    continue
                rows.append(dict(iso3=iso, year=2020, indicator=CODE[key], value=val))
                rows.append(dict(iso3=iso, year=2015, indicator=CODE[key], value=val * 2))  # older, must be ignored
    return pd.DataFrame(rows), pd.DataFrame(countries)


def test_recovers_archetypes():
    raw, countries = synthetic()
    out = run(raw, countries)
    assert out["k_by_silhouette"] == 3
    assert out["ari_income"] > 0.95          # income column holds the true archetype here
    assert abs(out["ari_region"]) < 0.1      # regions were assigned at random
    # clusters ordered by life expectancy: A = weakest
    meds = [c["median"]["life_exp"] for c in out["clusters"]]
    assert meds == sorted(meds)


def test_output_shape():
    raw, countries = synthetic()
    out = run(raw, countries, k=4)
    assert out["k"] == 4 and len(out["clusters"]) == 4
    assert len(out["countries"]) == 75
    c = out["countries"][0]
    assert len(c["pc"]) == 3 and set(c["values"]) == {v[0] for v in INDICATORS.values()}
    assert abs(sum(out["pca_explained"]) - 1) < 1  # sanity: 3 shares, each in [0, 1]
    assert set(out["names"]) == {"A", "B", "C", "D"}  # one entry per cluster, even if unnamed


def test_latest_year_used():
    raw, countries = synthetic()
    out = run(raw, countries)
    c = next(x for x in out["countries"] if x["values"]["life_exp"] is not None)
    assert c["values"]["life_exp"] < 100  # 2020 value, not the doubled 2015 one


def test_drops_sparse_countries():
    raw, countries = synthetic()
    raw = raw[~((raw.iso3 == "L00") & (raw.indicator != CODE["life_exp"]))]
    out = run(raw, countries)
    assert "L00" not in {c["iso3"] for c in out["countries"]}

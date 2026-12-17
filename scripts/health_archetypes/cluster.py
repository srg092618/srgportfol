"""Cluster countries into health-system archetypes and export data for the site demo.

Steps:
  1. Latest value per country and indicator (2012-2023 window).
  2. Drop countries missing too many indicators; fill the rest with the median
     of the country's region and income group.
  3. Log-transform skewed indicators, then standardize (z-scores).
  4. k-means for k = 3..8; pick k by silhouette score.
  5. PCA to 3 components for the 3D view (clustering itself uses all indicators).
  6. Compare clusters with World Bank regions and income groups (adjusted Rand
     index), the way the digits demo compared clusters with the true digits.

Usage:
    python scripts/health_archetypes/cluster.py            # after fetch.py
    python scripts/health_archetypes/cluster.py --k 5      # force a k
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import adjusted_rand_score, silhouette_score
from sklearn.preprocessing import StandardScaler

try:
    from fetch import INDICATORS, OUT  # run as a script
except ImportError:  # imported as a package (tests)
    from .fetch import INDICATORS, OUT

SITE_JSON = Path(__file__).resolve().parents[2] / "site" / "demos" / "health-archetypes" / "data.json"
MAX_MISSING = 0.3
K_RANGE = range(3, 9)
SEED = 42

# Archetype names, filled in by hand after reading the cluster profiles (Phase 2).
# Keyed by k because the letters mean different groups at different k: "B" at k=3
# is not "B" at k=4. Letters are ordered by median life expectancy (A = lowest).
# Leave a name as "" to show just the letter. Rerun cluster.py after editing.
NAMES: dict[int, dict[str, str]] = {
    3: {"A": "Low-resource, donor-supported", "B": "Middle-capacity, mixed financing", "C": "High-spending, established"},
    4: {"A": "", "B": "", "C": "", "D": ""},
    5: {"A": "", "B": "", "C": "", "D": "", "E": ""},
}


def latest_wide(raw: pd.DataFrame) -> pd.DataFrame:
    """Long rows -> one row per country, one column per indicator (most recent year)."""
    latest = raw.sort_values("year").groupby(["iso3", "indicator"]).last().reset_index()
    wide = latest.pivot(index="iso3", columns="indicator", values="value")
    return wide.rename(columns={c: INDICATORS[c][0] for c in wide.columns if c in INDICATORS})


def impute(wide: pd.DataFrame, countries: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series]:
    cols = [v[0] for v in INDICATORS.values() if v[0] in wide.columns]
    wide = wide[cols]
    frac_missing = wide.isna().mean(axis=1)
    wide = wide[frac_missing <= MAX_MISSING].copy()
    meta = countries.set_index("iso3").reindex(wide.index)
    filled = wide.copy()
    for keys in (["region", "income"], ["income"], ["region"]):
        groups = [meta[k] for k in keys]
        filled = filled.fillna(wide.groupby(groups).transform("median"))
    filled = filled.fillna(wide.median())
    return filled, frac_missing.reindex(filled.index)


def transform(df: pd.DataFrame) -> tuple[np.ndarray, StandardScaler]:
    logs = {v[0] for v in INDICATORS.values() if v[2]}
    x = df.copy()
    for c in x.columns:
        if c in logs:
            x[c] = np.log1p(x[c].clip(lower=0))
    scaler = StandardScaler().fit(x)
    return scaler.transform(x), scaler


def choose_k(z: np.ndarray, k_range=K_RANGE) -> tuple[int, dict]:
    scores = {}
    for k in k_range:
        labels = KMeans(k, n_init=50, random_state=SEED).fit_predict(z)
        scores[k] = float(silhouette_score(z, labels))
    return max(scores, key=scores.get), scores


def order_clusters(labels: np.ndarray, df: pd.DataFrame) -> np.ndarray:
    """Renumber clusters from lowest to highest median life expectancy, so A is always the weakest."""
    med = pd.Series(df["life_exp"].values).groupby(labels).median().sort_values()
    remap = {old: new for new, old in enumerate(med.index)}
    return np.array([remap[l] for l in labels])


def run(raw: pd.DataFrame, countries: pd.DataFrame, k: int | None = None) -> dict:
    wide = latest_wide(raw)
    data, missing = impute(wide, countries)
    z, _ = transform(data)
    best_k, sil = choose_k(z)
    k = k or best_k
    labels = KMeans(k, n_init=50, random_state=SEED).fit_predict(z)
    labels = order_clusters(labels, data)

    pca = PCA(n_components=3, random_state=SEED).fit(z)
    pcs = pca.transform(z)
    meta = countries.set_index("iso3").reindex(data.index)
    zdf = pd.DataFrame(z, index=data.index, columns=data.columns)
    letters = "ABCDEFGH"

    return {
        "k": int(k),
        "k_by_silhouette": int(best_k),
        "silhouette": {str(kk): round(v, 4) for kk, v in sil.items()},
        "ari_region": round(float(adjusted_rand_score(meta.region, labels)), 4),
        "ari_income": round(float(adjusted_rand_score(meta.income, labels)), 4),
        "pca_explained": [round(float(v), 4) for v in pca.explained_variance_ratio_],
        "pca_loadings": {c: [round(float(v), 4) for v in pca.components_[:, i]] for i, c in enumerate(data.columns)},
        "names": {letters[c]: NAMES.get(k, {}).get(letters[c], "") for c in range(k)},
        "indicators": [{"key": v[0], "code": code, "label": v[1], "log": v[2]}
                       for code, v in INDICATORS.items() if v[0] in data.columns],
        "clusters": [{
            "id": letters[c],
            "n": int((labels == c).sum()),
            "profile_z": {col: round(float(zdf[labels == c][col].mean()), 3) for col in data.columns},
            "median": {col: round(float(data[labels == c][col].median()), 2) for col in data.columns},
        } for c in range(k)],
        "countries": [{
            "iso3": iso,
            "name": meta.at[iso, "name"],
            "region": meta.at[iso, "region"],
            "income": meta.at[iso, "income"],
            "cluster": letters[labels[i]],
            "pc": [round(float(v), 3) for v in pcs[i]],
            "imputed_share": round(float(missing.iloc[i]), 2),
            "values": {col: (None if pd.isna(wide.at[iso, col]) else round(float(wide.at[iso, col]), 2))
                       for col in data.columns},
        } for i, iso in enumerate(data.index)],
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--k", type=int, default=None, help="force the number of clusters")
    args = ap.parse_args()
    raw = pd.read_csv(OUT / "raw.csv")
    countries = pd.read_csv(OUT / "countries.csv")
    result = run(raw, countries, args.k)
    SITE_JSON.parent.mkdir(parents=True, exist_ok=True)
    SITE_JSON.write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
    print(f"k={result['k']} (silhouette pick {result['k_by_silhouette']}), "
          f"{len(result['countries'])} countries, ARI region {result['ari_region']}, income {result['ari_income']}")
    for c in result["clusters"]:
        name = result["names"][c["id"]] or "(unnamed)"
        print(f"  {c['id']}: {c['n']:3d} countries, median life expectancy {c['median']['life_exp']}  {name}")
    print(f"wrote {SITE_JSON}")


if __name__ == "__main__":
    main()

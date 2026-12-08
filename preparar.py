"""Reproduz a análise de 2025 a partir das doze partições mensais do ONS."""
import argparse
import calendar
import hashlib
import json
import math
from pathlib import Path
from urllib.request import urlretrieve

import pandas as pd

SOURCE = "https://ons-aws-prod-opendata.s3.amazonaws.com/dataset/geracao_usina_2_ho/"
STATES = ["AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"]
FUELS = {"Eólica": "vento", "Fotovoltaica": "solar"}
FIELDS = ["din_instante", "id_estado", "cod_modalidadeoperacao", "nom_tipocombustivel", "id_ons", "val_geracao"]
ROOT = Path(__file__).resolve().parent


def analyze(path, month):
    raw = pd.read_parquet(path, columns=FIELDS)
    selected = raw[raw.id_estado.isin(STATES) & raw.nom_tipocombustivel.isin(FUELS)
                   & raw.cod_modalidadeoperacao.eq("Conjunto de Usinas")].copy()
    assert not selected.duplicated(["din_instante", "id_ons"]).any()
    selected["mw"] = pd.to_numeric(selected.val_geracao, errors="raise")
    if not selected["mw"].dropna().map(math.isfinite).all():
        raise ValueError("Geração não finita na partição ONS.")
    grouped = selected.groupby(["din_instante", "nom_tipocombustivel"]).mw
    totals = grouped.sum(min_count=1).where(grouped.count() == grouped.size())
    hours = calendar.monthrange(2025, month)[1] * 24
    index = pd.date_range(f"2025-{month:02}-01", periods=hours, freq="h")
    assert selected.din_instante.isin(index).all()
    series = totals.unstack().rename(columns=FUELS).reindex(index=index, columns=list(FUELS.values()))
    paired = series.dropna()
    curve = paired.groupby(paired.index.hour).mean().reindex(range(24))
    four = paired[paired.index.hour == 16].rename(index=lambda t: t.date())
    eight = paired[paired.index.hour == 20].rename(index=lambda t: t.date())
    change = eight.subtract(four).dropna()
    days = [{"data": str(day), "vento": round(r.vento, 3), "solar": round(r.solar, 3),
             "subiu": bool(r.vento > 0), "caiu": bool(r.solar < 0)} for day, r in change.iterrows()]
    return {"horas_previstas": hours, "horas_validas": len(paired), "dias": days,
            "curva": [{"hora": h, "vento": round(r.vento, 3) if pd.notna(r.vento) else None,
                       "solar": round(r.solar, 3) if pd.notna(r.solar) else None}
                      for h, r in curve.iterrows()]}


def main(cache):
    cache.mkdir(parents=True, exist_ok=True)
    result = {}
    for m in range(1, 13):
        file = cache / f"{m:02}.parquet"
        url = SOURCE + f"GERACAO_USINA-2_2025_{m:02}.parquet"
        if not file.exists():
            tmp = file.with_suffix(".part")
            urlretrieve(url, tmp)
            tmp.replace(file)
        row = analyze(file, m)
        row["fonte"] = url
        row["sha256"] = hashlib.sha256(file.read_bytes()).hexdigest()
        result[f"{m:02}"] = row
    (ROOT/"docs/dados.json").write_text(json.dumps(result, ensure_ascii=False, allow_nan=False), encoding="utf8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("pasta_cache", type=Path)
    main(parser.parse_args().pasta_cache)


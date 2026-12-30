"""Run from the UrbanShade v1.0 project root with the project dependencies installed."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path.cwd()))
from findings import calculate, RESULT
import numpy as np
import rasterio

meta, heat, zones, rows = calculate()
zone = next(i for i,r in enumerate(rows,1) if r['geoid']=='48121021635')
chosen = (zones == zone) & (heat == 3)
print('row, column (zero based)',np.argwhere(chosen)[0])
series,cutoffs=[],[]
for year in range(2022,2026):
    with rasterio.open(RESULT/'summer'/f'{year}.tif') as src:
        a=src.read(1,masked=True).filled(np.nan)
    series.append(a[chosen])
    cutoffs.append(np.nanpercentile(a,90))
    print(year,round(float(series[-1][0]),1),round(float(cutoffs[-1]),1))
t=np.stack(series)
hits=t>=np.array(cutoffs)[:,None]
assert chosen.sum()==108 and (hits.sum(axis=0)==3).all() and not hits[1].any()
assert (t[1]>t[[0,2,3]].max(axis=0)).sum()==107
print('All 108 missed 2023. For 107 it was their hottest summer.')

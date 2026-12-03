"""Build the binned H->tautau demo spectrum from ATLAS Higgs ML Challenge 2014 open data (CERN Open Data record 328).
Selection: LightGBM trained on KaggleSet 't' WITHOUT mass variables (to avoid sculpting the background),
applied to KaggleSet 'v'. Output: expected signal/background per mass bin (KaggleWeight, ~20.3 fb^-1 at 8 TeV)."""
import sys, json, numpy as np, pandas as pd, lightgbm as lgb
src, out = sys.argv[1], sys.argv[2]
df = pd.read_csv(src).replace(-999.0, np.nan)
drop = ["EventId","Weight","KaggleSet","KaggleWeight","Label","DER_mass_MMC","DER_mass_vis","DER_mass_jet_jet"]
feats = [c for c in df.columns if c not in drop]
y = (df["Label"]=="s").astype(int).values
t = (df["KaggleSet"]=="t").values; v = (df["KaggleSet"]=="v").values
w = df["KaggleWeight"].values
# balance classes in training
wt = w[t].copy(); yt=y[t]
wt[yt==1] *= wt[yt==0].sum()/wt[yt==1].sum()
clf = lgb.LGBMClassifier(n_estimators=400, learning_rate=0.05, num_leaves=63, random_state=42, verbose=-1)
clf.fit(df.loc[t,feats], yt, sample_weight=wt)
score = clf.predict_proba(df.loc[v,feats])[:,1]
m = df.loc[v,"DER_mass_MMC"].values; yv=y[v]; wv=w[v]
bins = np.arange(50,205,5.0)
def Z(s,b): return np.sqrt(2*((s+b)*np.log(1+s/b)-s))
best=None
for q in [0.5,0.7,0.8,0.85,0.9,0.93,0.95,0.97]:
    c = score>np.quantile(score,q)
    hs,_=np.histogram(m[c&(yv==1)],bins,weights=wv[c&(yv==1)]); hb,_=np.histogram(m[c&(yv==0)],bins,weights=wv[c&(yv==0)])
    zb=np.sqrt(sum(Z(a,b)**2 for a,b in zip(hs,hb) if b>0))
    win=(bins[:-1]>=105)&(bins[:-1]<145); zw=Z(hs[win].sum(),hb[win].sum())
    print(f"q={q} S={hs.sum():.1f} B={hb.sum():.1f} Zwin={zw:.2f} Zbins={zb:.2f}")
    if best is None or zw>best[0]: best=(zw,q,hs,hb)
zw,q,hs,hb=best
print("chosen q",q,"Zwin",zw)
json.dump({"source":"ATLAS Higgs Machine Learning Challenge 2014, CERN Open Data record 328 (doi:10.7483/OPENDATA.ATLAS.ZBP2.M5T8), CC0",
 "observable":"DER_mass_MMC (GeV)","bin_edges":bins.tolist(),
 "signal":np.round(hs,3).tolist(),"background":np.round(hb,3).tolist(),
 "selection":f"LightGBM score above the {int(q*100)}th percentile, trained without mass variables",
 "note":"Simulated ATLAS events (8 TeV, H->tau tau), weighted to the 2012 luminosity."}, open(out,"w"), indent=1)

import sys, numpy as np, pandas as pd
f = sys.argv[1]
df = pd.read_csv(f)
df = df.replace(-999.0, np.nan)
w = df["Weight"].values
s = (df["Label"]=="s").values
print(df.shape, "sum w s", w[s].sum(), "b", w[~s].sum())
m = df["DER_mass_MMC"].values
def Z(sv,bv): return np.sqrt(2*((sv+bv)*np.log(1+sv/bv)-sv)) if bv>0 else 0
cuts = {
 "all": np.ones(len(df),bool),
 "pt_h>100": df["DER_pt_h"].values>100,
 "pt_h>140": df["DER_pt_h"].values>140,
 "pt_h>100 & mT<40": (df["DER_pt_h"].values>100)&(df["DER_mass_transverse_met_lep"].values<40),
 "pt_h>140 & mT<30": (df["DER_pt_h"].values>140)&(df["DER_mass_transverse_met_lep"].values<30),
 "vbf: jj mass>500 & deta>3": (df["DER_mass_jet_jet"].values>500)&(df["DER_deltaeta_jet_jet"].values>3),
 "vbf+mT<40": (df["DER_mass_jet_jet"].values>500)&(df["DER_deltaeta_jet_jet"].values>3)&(df["DER_mass_transverse_met_lep"].values<40),
}
bins = np.arange(60,200,5)
for name,c in cuts.items():
    hs,_ = np.histogram(m[c&s], bins, weights=w[c&s]); hb,_=np.histogram(m[c&~s], bins, weights=w[c&~s])
    win=(bins[:-1]>=110)&(bins[:-1]<135)
    S,B=hs[win].sum(),hb[win].sum()
    print(f"{name:32s} S={S:8.1f} B={B:10.1f} Z={Z(S,B):.2f}  binsum Z={np.sqrt(sum(Z(a,b)**2 for a,b in zip(hs,hb) if b>0)):.2f}")

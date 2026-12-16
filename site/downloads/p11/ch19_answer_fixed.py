import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge

d = pd.read_csv("mini_p11.csv")
cols = ["naoh_M", "fa_kg_m3", "ggbfs_kg_m3", "activator_kg_m3"]
test = d["study_ref"].isin(["[43]", "[92]"]).values
y = d["strength28_cube_MPa"]
scaler = StandardScaler().fit(d.loc[~test, cols])
X = scaler.transform(d[cols])
model = Ridge(alpha=1.0).fit(X[~test], y[~test])
print("n_rows =", len(d))
print("n_test =", int(test.sum()))
print("r2_heldout =", round(model.score(X[test], y[test]), 4))

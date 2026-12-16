"""p11_splits.py: study-grouped folds that do not depend on the library version.

Why this file exists. The grouped splitter of scikit-learn deals studies of equal
size to folds in an order that changed between library versions (measured on
3 Dec 2026, see qc/ENV_AB.md). The folds of this book are therefore made by the
short rule below, written with NumPy only, so every reader gets the same folds.

Rule of study_folds (largest study first):
  1. count the rows of each study (studies in sorted order of their labels);
  2. order the studies by size with a stable sort, then reverse the order;
  3. deal each study to the fold that holds the fewest rows so far
     (the lowest fold number wins a tie).
"""
import numpy as np


def study_folds(groups, k=5):
    """Return the fold number (0 to k-1) of every row. Rows of one study share a fold."""
    labels, idx = np.unique(np.asarray(groups), return_inverse=True)
    if k > len(labels):
        raise ValueError("more folds than studies")
    sizes = np.bincount(idx)
    order = np.argsort(sizes, kind="stable")[::-1]
    rows_in_fold = np.zeros(k)
    fold_of_study = np.zeros(len(labels), dtype=int)
    for s in order:
        f = int(np.argmin(rows_in_fold))
        rows_in_fold[f] += sizes[s]
        fold_of_study[s] = f
    return fold_of_study[idx]


def shuffled_study_folds(groups, k=5, seed=0):
    """Fold numbers after a seeded shuffle of the studies (equal numbers of studies per fold)."""
    g = np.asarray(groups)
    labels = np.random.RandomState(seed).permutation(np.unique(g))
    fold = np.zeros(len(g), dtype=int)
    for f, part in enumerate(np.array_split(labels, k)):
        fold[np.isin(g, part)] = f
    return fold


class StudyKFold:
    """Splitter with the scikit-learn interface, built on study_folds.

    Use it wherever a `cv=` argument is expected, with the study column passed as groups:
        GridSearchCV(pipe, grid, cv=StudyKFold(5)).fit(X, y, groups=study)
        for train, test in StudyKFold(5).split(X, y, study): ...
    With seed=None the folds follow study_folds; with a seed they follow shuffled_study_folds.
    """

    def __init__(self, n_splits=5, seed=None):
        self.n_splits = n_splits
        self.seed = seed

    def get_n_splits(self, X=None, y=None, groups=None):
        return self.n_splits

    def split(self, X, y=None, groups=None):
        if groups is None:
            raise ValueError("pass the study column as groups")
        if self.seed is None:
            fold = study_folds(groups, self.n_splits)
        else:
            fold = shuffled_study_folds(groups, self.n_splits, self.seed)
        rows = np.arange(len(fold))
        for f in range(self.n_splits):
            yield rows[fold != f], rows[fold == f]

# Clustering Lab

Clustering for an advanced ML class: how to score a clustering against known
classes, and how hierarchical agglomerative clustering (HAC) builds a tree of
clusters. Nine linked tabs and a formula sheet, built for exam prep. Each tab
follows intuition → definition → formula → worked example → experiment.

Covers Murphy, *Probabilistic Machine Learning: An Introduction* §21.1
(introduction and evaluation: purity, Rand index, adjusted Rand index, mutual
information) and §21.2 (agglomerative clustering, single/complete/average
linkage, dendrograms, cost). Equation numbers 21.1–21.8 follow the 2022 MIT Press
edition.

## The page

| | Tab | What you can do |
|---|---|---|
| 1 | What is clustering? (§21.1) | Watch unlabeled points get colored by a real HAC run. Compare a feature matrix `X` with the dissimilarity matrix `D` (Euclidean or Manhattan), hovering cells to see the pair. Two equally defensible clusterings show why evaluation is hard. |
| 2 | Purity (§21.1.1.1, Eq. 21.1) | Drag class glyphs between cluster boxes (or into a new one). Shows each cluster's purity, the substituted formula, and a one-click demo of why singletons score a perfect 1. |
| 3 | Rand & ARI (§21.1.1.2, Eqs. 21.2–21.3) | Click two objects to see whether they're TP/TN/FP/FN and why. Shows a clickable pair confusion matrix with each count derived from binomials, plus the Rand and adjusted Rand indices with your numbers. A shuffle experiment compares R and AR under chance. |
| 4 | Mutual information (§21.1.1.3, Eqs. 21.4–21.5) | A joint-probability table with marginals and per-cell MI terms. Shows entropies, I(U,V) and NMI substituted, an information bar (H(V) = I + H(V\|U)), and presets from independent (I = 0) to perfect, including "pure but over-split". |
| 5 | HAC simulator (§21.2.1) | Add, drag and remove points, or load compact, elongated, chain or random data. Step back and forward, play, pause and reset. Switch the metric and linkage. Each step explains the merge, gives the runner-up, and shows the cluster dissimilarity matrix with its minimum highlighted and a dendrogram that grows step by step. |
| 6 | Linkage ★ (§21.2.1.1–3, Eqs. 21.6–21.8) | Drag two groups and switch between single, complete and average linkage. It draws the closest pair, the farthest pair, or every pair, and shows the distance table and substituted formula. Below that: all three linkages side by side on the same data, with diameter and gap comparisons, chaining, a live MST equivalence check, and an invariance demo under d², √d, log(1+d), eᵈ and affine maps that can search for average-linkage counterexamples. |
| 7 | Dendrogram | A draggable cut line and K buttons. The scatter colors stay synced with the tree, and hovering a merge highlights its points. Shows the K formula, the range of heights that give the same K, and the merge history. |
| 8 | Complexity | Measured operation counts for naive O(N³), priority-queue O(N² log N) and MST O(N²) on a log–log plot, with a run at a chosen N. Also a HAC vs. K-means table and a live side-by-side comparison. |
| 9 | Practice quiz | 24 questions: concepts, purity, Rand/ARI, MI, linkage arithmetic, next merge, dendrograms, complexity. You answer first; a wrong answer opens the worked solution. The score is saved in `localStorage`. |
| Σ | Formulas & checklist | Every formula on one page, common traps, and a 15-item mastery checklist that is saved in this browser. |

Cluster colors come from one palette (`UI.PAL`) and keep their meaning as K changes. When a cut moves from K−1 to K, only the part that splits off gets the new color.

## Files

| File | Role |
|---|---|
| `model.js` | The math, with no DOM: distances, linkages, naive HAC (Lance–Williams), heap HAC, Prim MST and Kruskal single link, cuts and stable colors, transforms, K-means, purity, pair counts, RI/ARI, MI/NMI, data sets |
| `questions.js` | Quiz questions. Numeric keys are computed by `model.js` |
| `ui.js` | Plot frame, drag, tooltips, tabs, cluster palette and class glyphs |
| `hac.js` | Shared point set, scatter widget, dendrogram renderer, tabs 5 and 7 |
| `intro.js`, `metrics.js`, `linkage.js`, `complexity.js`, `quiz.js` | Tabs 1, 2–4, 6, 8, and 9 + checklist |

Like the other modules, it uses no framework and no build step. KaTeX is loaded from cdnjs.

## Check the math

```sh
node test-math.js
```

The 72 checks all pass. They cover:

- Murphy's Fig. 21.1 numbers: purity 12/17, TP/FP/FN/TN = 20/20/24/72, R = 0.68, ARI ≈ 0.243 and NMI ≈ 0.36
- pair counts from binomials against brute-force enumeration
- edge cases: singletons, a perfect clustering, independence, and chance baselines (mean ARI ≈ 0)
- the linkage formulas
- each HAC merge being the global minimum of the linkage recomputed from the points
- monotone heights, and the heap and naive versions giving the same tree
- single link = MST
- invariance of single and complete linkage under increasing transforms, and the failure of average linkage (except for affine maps)
- stable cut colors
- the N³/6 comparison count
- every quiz key

# Mixtures & Spectral Clustering Lab

Mixture models, EM and spectral clustering for an advanced ML class, built for
exam prep. Every major concept follows the same nine steps: **problem → why old
methods fail → intuition → interactive demo → equation → every variable →
worked example → what it means → check yourself**. Every number on the page is
computed live in your browser from the data you see.

Covers Murphy, *Probabilistic Machine Learning: An Introduction* §21.4
(clustering with mixture models: GMMs, K-means as a special case of EM,
unidentifiability and label switching, Bayesian model selection, mixtures of
Bernoullis), §21.5 (spectral clustering, normalized cuts, eigenvectors of the
graph Laplacian, random walks, the kernel PCA connection) and §21.6
(biclustering, nested partitioning).

## The page

A sidebar lists the modules. Each entry shows a mastery bar.

| | Module | What you can do |
|---|---|---|
| 1 | Why K-means is limited | Six data sets: spherical, elliptical, unequal variances, overlapping, concentric circles, two moons. K-means, GMM (EM) and spectral clustering run side by side on each, with Voronoi cells, GMM ellipses, the similarity graph, accuracy after relabelling, and a "why it succeeds or fails" note per method. Clicking drops a probe point that compares distances with responsibilities. |
| 2 | Gaussian mixtures | A 1-D mixture showing each π_k𝒩_k and their sum, with live integrals: weighted = 1, unweighted = K. A 2-D mixture with draggable means and sliders for σ₁, σ₂, ρ and weights, so Σ stays valid. Click a point for the full responsibility calculation: numerator, denominator, normalized result. Soft/hard toggle. |
| 3 | EM ★ | Six points done fully by hand, with E-step and M-step tables and every substitution shown. Animated 2-D EM: k-means++ / random / bad / drag-to-place initialization, separate E and M steps, ghosts of the old parameters, play/pause/step/reset, a point inspector, and a log-likelihood plot with a monotonicity check. Also shows why E and M need each other, the M-step derivation, and the Jensen bound. |
| 4 | K-means as a special case | K-means and restricted EM run from the same start. Three independent toggles: σ²I covariance, equal π, hard assignments. A σ slider shows the soft → hard limit. With all three on, the two runs match exactly; this is checked live. Includes a 7-step derivation with no skipped algebra. |
| 5 | Covariance matrices | Three synced ways to set Σ: σ₁/σ₂/ρ, the raw entries (clamped so Σ stays positive definite), and λ₁/λ₂/θ. Shows eigenvectors drawn with length √λ, the rotation argument, and a hand eigendecomposition. Full, tied, diagonal and spherical EM fits are compared by ℓ, parameter count and BIC. |
| 6 | Label switching & model selection | Swap the labels and ℓ is unchanged (to 10 decimals), with the mirror-image likelihood surface. Gibbs traces with relabelling moves show naive posterior means collapsing; the μ₁ < μ₂ ordering fixes it. Covers the Bayesian Occam's razor, then WAIC (lppd vs. p_WAIC) and BIC for K = 1–5. |
| 7 | Mixtures of Bernoullis | A basket builder with editable μ_kd: term-by-term p(x\|μ_k), mixture likelihood and responsibilities. Why multiply (conditional independence), and the correlation the mixture creates. EM on 80 shoppers with prototype images. A table maps it onto the GMM. |
| 8 | Spectral clustering ★ | A 4–6 node graph editor: add or remove nodes and edges, set weights. Live W, D, L, L_sym, eigenvalues and eigenvectors; selecting a node or edge highlights the matching entries and explains where each number comes from. Live check that the number of zero eigenvalues equals the number of components. Step-by-step derivation of fᵀLf = ½Σw(f_i−f_j)² with your own f. A weak-bridge ε slider (λ₂ ≈ 2ε/3, Fiedler vector). A four-panel pipeline: data → similarity graph → eigenvector embedding → clustering. |
| 9 | Normalized cuts & random walks | Click nodes to choose a cut. Shows cut, vol and Ncut term by term, and brute-force min cut (which isolates a single node) vs. min Ncut. An animated random walker with visit counts against the stationary distribution, and P(leave A) = cut/vol(A). Also L_rw = I − P and the kernel PCA connection. |
| 10 | Biclustering | A users × movies heat map. Drag rows and columns, sort them, compare rows-only clustering with biclustering, and reveal the block means θ_kl. Includes the per-user assignment cost and nested partitioning (crosscat). |
| 11 | Practice & mastery | 40 questions: concepts, hand calculations, derivations, predict-then-run experiments and exam-style questions. Hints are progressive, derivations reveal one step at a time, and nothing is shown until you ask. A mastery tracker per module combines visits, the in-module checks and practice, and is saved in `localStorage`. |
| Σ | Cheat sheet | Every key equation with its meaning, when to use it, and common mistakes, plus a "which algorithm?" table. |

Cluster colors are fixed across the page: cluster 1 blue, 2 orange, 3 green, 4 violet. Soft assignments blend those colors by responsibility.

## Files

| File | Role |
|---|---|
| `model.js` | Core math, no DOM: RNG and samplers, Gaussians, 2×2 and Jacobi eigen-solvers, data sets, K-means, GMM E/M steps with full/tied/diag/spherical/fixed covariances, 1-D GMM, affinities, Laplacians, components, cuts, Ncut, random walks, Bernoulli mixtures, Gibbs sampling and WAIC, block-model biclustering |
| `model-a.js`, `model-b.js`, `model-c.js` | Module-specific math: responsibility breakdowns and EM traces; K-means/EM runs and covariance fits; graph builders, Fiedler vectors, walk simulation and biclustering helpers |
| `ui.js` | Plot frames, drag, tooltips, heat maps, matrices, the play/pause/step bar, check questions with hints, progress storage, sidebar navigation |
| `m1.js` … `m10.js` | One file per module |
| `questions.js`, `quiz.js` | Practice bank (numeric keys computed with `model.js`), Module 11, mastery tracker, cheat sheet |
| `styles*.css` | Base styles plus per-module additions |

Like the other modules, it uses no framework and needs no build step. KaTeX loads from cdnjs.

## Check the math

```sh
node test-math.js
```

All 92 checks pass. They cover:

- **Eigen-solver and Gaussians:** the Jacobi eigen-solver, and Gaussian and mixture normalization.
- **GMM and EM:** responsibilities sum to 1; EM never decreases ℓ, for all four covariance types on all six data sets; M-step identities; label-switching invariance.
- **K-means as EM:** hard EM with σ²I and equal weights reproduces K-means exactly, and the σ → 0 limit.
- **Graph Laplacians:**
  - rows of L sum to 0 and L is PSD;
  - fᵀLf = ½Σw(f_i−f_j)²;
  - the number of zero eigenvalues equals the number of components;
  - L_sym and L_rw share eigenvalues;
  - a weak bridge gives λ₂ ≈ 2ε/3.
- **Cuts and random walks:** min cut isolates the pendant node while min Ncut splits the triangles; πP = π; escape probability = cut/vol.
- **Spectral clustering:** solves the circles and moons where K-means fails.
- **Bernoulli mixtures:** probabilities sum to 1 over {0,1}^D; EM is monotone.
- **Gibbs and WAIC:** relabelling moves and the ordering constraint behave as expected; WAIC is label-invariant and prefers the true K.
- **Biclustering:** recovers the planted blocks.
- **Practice bank:** every quiz key.

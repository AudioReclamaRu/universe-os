# Observer escape 027 — invariant without reconstruction

Additive research candidate on PR #43, 65cc4b68e296087ff419e1fc8811638bc976768d. No change to prior stages. Classical partial identification, not a new physical theory. The observer retains all integer tables compatible with declared exact aggregate observations. It distinguishes a unique hidden state, identified property, ambiguous property, and contradiction. No uniform distribution over compatible tables is asserted. No inferred table is labelled a recorded observation.

## Exact restricted model
For group i, M_i and F_i are recorded positive integer population counts and A_i the total number of recorded admissions; T is the recorded aggregate female admission count. Unknown x_i is the female admission count per group. Male admissions equal A_i-x_i. Every compatible table corresponds bijectively to integers max(0,A_i-M_i)<=x_i<=min(F_i,A_i), with sum x_i=T. Incompatible margins return CONTRADICTED_MARGINS, without vacuous invariant assertions. Input restricts 1–12 groups, positive group denominators <=100000. Counting refuses residual sum above 100000 rather than approximating. This is not a general nonlinear constraint solver.

The count is the coefficient of a product of finite geometric sums after subtracting lower bounds. Sliding-window dynamic programming uses BigInt, O(nR) time and O(R) space, where R is the smaller distance of T from the lower/upper sum. No enumeration of billions of tables. For a linear objective, assign remaining units in ascending/descending coefficient order; exchange argument proves sharp attained extrema under the one sum constraint. Exact rational arithmetic for equal-group mean female-minus-male admission-rate difference and pooled difference, with decimal display only. Per-group marginal bounds are sharp individually but cannot be combined arbitrarily. Strict-positive group gap iff x_i >= floor(A_i F_i/(M_i+F_i))+1. Enumerate the at most 2^12 sign patterns, tighten each coordinate interval and test sum feasibility; return all possible counts and a witness table for each attainable count. This avoids inferring the identity of a group from an existential bound. Every claim conditional on exact supplied counts, no measurement error model or causal interpretation.

## Archive
[R documentation](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/UCBAdmissions.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/datasets/UCBAdmissions.csv), pinned Git blob 991588707083705c2bf8371baea44889794a3a3c. Six largest Berkeley departments in 1973, 24 aggregate cells, 4526 applications recorded in table. The archive is used to emulate hiding intersections, not a historical record of missing data. Input margins: within-department applicant counts by recorded sex, total admissions per department, and global female admission count. Full table retained only for descriptive verification. No prospective experiment, causal claim, individual prediction, claim about all admissions at Berkeley, or evaluation of present-day policy. Choice of archive, exact-margin model and equal-department weighting author-selected. Equal-department rate contrast is descriptive and not a causal adjusted effect.

Result: 3,857,371,856 compatible integer tables. Pooled difference is fixed at -0.14164542824654186. Equal-group mean difference has sharp interval [-0.19900390966838766, 0.13823327449879502], both attained. Neither sign nor every group's direction is identified, yet at least one group must have a strictly positive difference: possible number of such groups is exactly 1 through 6. The actual archive has four such groups and equal-group mean gap 0.03600297173788926. These comparisons do not attribute reasons for the recorded differences. Explicit alternative witness vectors demonstrate ambiguity. Count is not a probability or measure of statistical likelihood.

## Actual execution
Standalone Node.js v22.16.0 in isolated Linux container. Exact source archive hash matched pinned Git blob. Executed selftest (12 checks plus 352 independent small-box enumeration cases, each comparing count and both extrema, plus 125 small-margin enumeration cases comparing count and attainable sign-count set), identify (output matched benchmark identification), benchmark twice (byte-identical report), invalid archive hash and malformed JSON rejection. This is a local executable test, not a claim of clean repository checkout, independent CI or whole-stack green. Uploaded script, report and example Git blobs checked against actual local files:
- invariant_observer.js: ac4228b3d3eba2769dcac88060e5a86b5e9c8488
- invariant_report.json: 7e95f63cf51bd7bfb14fcca2d0e210e22a70935e
- margins_example.json: 535d130067d2bb2deb82b249ec2add075976938f
- report SHA256 a77d3631f86ed913df33768a6a680596c58cd9fd533f5c206aef583ecda6aacd

```sh
node invariant_observer.js selftest
node invariant_observer.js identify margins_example.json
node invariant_observer.js benchmark UCBAdmissions.csv
```

Retrieve exact decoded archive via https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/991588707083705c2bf8371baea44889794a3a3c. No previous-stage full replay or independent CI this turn. No deployment, no ontology change, no physical admission.

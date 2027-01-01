
# Credit One Bank AJO Campaigns, Journeys, Custom Actions & Waterfall Proof · Aug 2024–Present

[![CI](https://github.com/prathistgowda/bank-ajo-campaign-journey-waterfall-proof/actions/workflows/ci.yml/badge.svg)](https://github.com/prathistgowda/bank-ajo-campaign-journey-waterfall-proof/actions/workflows/ci.yml) ![Synthetic](https://img.shields.io/badge/data-synthetic%20only-orange)

**Live demo:** https://prathistgowda.github.io/bank-ajo-campaign-journey-waterfall-proof/

## What this is

A deterministic, synthetic proof engine for the production Credit One Bank pattern:
AJO campaigns and event / audience-qualification journeys doing the customer
work, custom actions handing off to surrounding systems, and CJA
waterfall reporting proving what actually happened — entered, qualified,
suppressed, sent, delivered, bounced, engaged, converted.

**Credit One Bank is named as project context only. No bank/client data, code, confidential details, measured production metrics or official endorsement.** Every number
in the demo and fixtures is labelled synthetic.

## What it checks

- Campaigns: named AEP audience/qualification, consent re-checked at send,
  shared frequency cap, quiet hours by customer time zone, personalization
  fallbacks
- Journeys: named entry and exit, re-entrance/dedupe policy, consent
  re-check after waits, stale-profile branch guard
- Custom actions: idempotency key, retry safety after timeout-after-accept,
  timeout/error path with owner, response mapping, sensitive-field payload
  guard, endpoint rate/concurrency limit
- Waterfall: one entered cohort, qualified = sent + suppressed + held,
  delivered + bounced reconciled to sent, downstream stages never exceeding
  parents, person-based counting, named denominators, late-feedback and
  attribution windows

Verdict: `READY` / `CONDITIONAL` / `HOLD`, with severity findings, fixes and
reconciled waterfall rates.

## Run

```bash
npm start   # demo at http://localhost:4173
npm test    # 14 deterministic engine tests
```

## Architecture

```text
Campaign audience / journey entry -> send-time consent + caps -> custom-action handoff (idempotency key)
        -> message feedback -> person-based CJA waterfall (named denominators) -> READY / CONDITIONAL / HOLD
```

Inputs are labelled synthetic campaign, journey, consent, custom-action and feedback records. The deterministic engine in `src/engine.mjs` evaluates eligibility at send time — not entry time — classifies custom-action retries, and reconciles every waterfall stage back to persons before a verdict is issued.

## Failure modes covered

| Seam | What breaks | Proof demanded |
|---|---|---|
| Entry-time consent | Opt-out during a wait still receives the send | Consent re-checked at the send node |
| Timeout-after-accept | Blind retry duplicates the downstream action | Idempotency key + retry classification |
| Shared caps / quiet hours | Campaign and journey each pass, together they over-send | One cap ledger across surfaces |
| Waterfall denominators | Stage rates inflate because denominators silently change | Named denominator per stage, person-based |

## Limitations / boundaries

Synthetic proof engine rebuilt from project patterns. Credit One Bank is named as project context only — no bank data, code, confidential details or official endorsement, and the simulator was not used in that project. Verify behaviour against current Adobe Experience League documentation and sandbox evidence.

## Expert decision brief

- **Decision:** Publish the campaign/journey, publish conditionally, or hold —
  volume is earned by reconciliation, not by a clean canvas.
- **Failure seam:** Entry-time eligibility, wait-time consent change,
  custom-action timeout-after-accept and message feedback each look correct
  alone; composed, they double-send, send after opt-out, or report a
  waterfall no cohort can reproduce.
- **Proof to demand:** Send-time consent/suppression evidence, idempotent
  custom-action duplicate test, error-path drill, and a person-based
  waterfall reconciled stage to stage with named denominators before volume.
- **Hold / rollback trigger:** Consent not re-checked at send or after a
  wait, retry without idempotency, sensitive field in payload, or any
  waterfall stage exceeding its parent. Pause entry; do not restate history.

## Experience mapping

AJO/CJA Developer work at Credit One Bank (Aug 2024–Present): AJO
campaigns and event-based / audience-qualification journeys with custom
actions, consent/suppression and frequency controls, and CJA waterfall
reports/dashboards reconciling entry, qualification, suppression, send,
delivery, engagement and conversion. Modelled synthetically from project
patterns — the simulator itself was not used in that project.

Synthetic, deterministic proof only — verify product behaviour against
current Adobe Experience League documentation and sandbox evidence.

---
draft: true
title: Agent console
org: LeadSquared
order: 2
metric: −40%
metricLabel: bundle size
summary: Cut the bundle by 40% and load time by 2.5 s for 500+ support agents.
tech: [Webpack 5, code splitting, Lighthouse, New Relic]
artLabel: 'Bundle bars: the after bundle is 60 percent of the before bundle, with two lazy chunks loading later'
art: |
  before │████████████████████│
  after  │████████████        │ −40%
  lazy   │            ░░░     │
  lazy   │               ░░   │
---

## The problem

Write 2 to 3 sentences: the Service Cloud Agent UI, who used it, what felt slow.

## Constraints

## What I built

Code splitting, lazy loading, tree shaking. What you measured first and why.

## Results

40% smaller bundle, 2.5 s faster load, tracked with Lighthouse and New Relic.

## What I'd do differently

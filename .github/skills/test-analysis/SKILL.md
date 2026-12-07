---
name: test-analysis
description: Evaluates whether tests adequately cover a code change. Use when reviewing test additions or assessing missing test coverage.
---

# Test analysis

## Assess the change

Identify:

- The behavior introduced or modified
- The most important success and failure paths
- Boundary values and invalid inputs
- Security and authorization cases
- Compatibility and migration cases

## Evaluate tests

For each behavior, determine whether tests verify:

- The expected result
- The absence or handling of side effects
- Error propagation or status
- Backward compatibility
- Idempotency when relevant
- Concurrency or ordering behavior when relevant

## Identify gaps

Report missing tests only when there is meaningful risk that the change could regress or fail silently.

Include:

- A concise description of the missing scenario
- Why that scenario matters
- A suggested test structure or assertion

Do not claim that coverage is complete solely from the existence of tests.

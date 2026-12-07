---
name: code-review
description: Performs a focused code review of a diff or pull request. Use when asked to review, audit, or inspect code changes.
---

# Code review

## 1. Scope

Determine:

- What behavior is being changed
- Which files and paths are affected
- Which public APIs or interfaces may be impacted
- Which assumptions and dependencies are involved

## 2. Review checklist

### Correctness

- Verify control flow and return values.
- Check boundary conditions and empty, null, or malformed input.
- Check asynchronous behavior, races, retries, and cancellation.
- Check loops, state transitions, and resource lifecycle.
- Confirm that error paths do not corrupt state or leak resources.

### Security

- Check untrusted input handling and output encoding.
- Check authentication and authorization boundaries.
- Look for injection, traversal, unsafe deserialization, and secret exposure.
- Check that secrets and sensitive data are not logged or returned.

### Reliability

- Check for exceptions that need handling or should propagate.
- Check partial failures and idempotency.
- Check backward compatibility and migrations.
- Check transaction boundaries and rollback behavior.

### Maintainability

- Check that abstractions are clear and responsibilities are separated.
- Flag duplicated logic only when it creates a concrete maintenance risk.
- Avoid nitpicks unrelated to correctness or safety.

## 3. Test coverage

Check whether tests cover:

- The normal path
- Failure and boundary cases
- Security-sensitive behavior
- Compatibility or migration behavior

## 4. Response format

Report findings only when you can identify:

1. The affected location
2. The concrete issue
3. The likely impact
4. A practical fix or validation step

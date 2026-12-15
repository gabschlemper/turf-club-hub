# Project decisions
- Expense creation writes paid_at and paid_amount atomically; the database trigger enforces automatic full payment and synchronizes amount edits, so every new expense represents a completed payment.
- Finance hook tests mock the data client and run in Vitest/jsdom, so payment rules can be checked without changing club records.

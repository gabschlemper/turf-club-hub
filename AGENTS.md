# Project decisions
- Expense creation writes paid_at and paid_amount atomically; the database trigger enforces automatic full payment and synchronizes amount edits, so every new expense represents a completed payment.
- Finance hook tests mock the data client and run in Vitest/jsdom, so payment rules can be checked without changing club records.
- Keep soft_delete SECURITY INVOKER with fixed statements for its allowed tables and authenticated admin checks; caller RLS must enforce club isolation without dynamic SQL.
- The soft-delete browser regression runs only on its own event fixtures, so security checks never delete existing business records.
- Debt payment edits use debtPaymentUpdate to clear both payment fields atomically when reopening; overdue status remains derived from due_date, independently of expenses.
- Admin debt-card payment switches reuse debtPaymentUpdate and updateDebt, disabling switches during writes and retaining the saved state on errors to prevent duplicate or misleading payment changes.
- Financial reports use a SECURITY INVOKER RPC for filtering and SQL totals, keeping RLS and avoiding row-limit truncation of exports; report dates use the expense date or debt due date.

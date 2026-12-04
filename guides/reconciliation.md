<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Reconciliation and Linked Accounts

Your ledger should track payments made by your product. To do this, represent every external account (bank accounts, payment processors) as a linked ledger account, and split every money movement into two entry types: one for the logical event, one for the bank reconciliation.

## Linked Accounts

A linked account connects a ledger account to an external financial system. Use set_account_linked_account:

set_account_linked_account(accountId, linkId: "{{link_id}}", externalId: "{{external_account_id}}")

- linkId: Identifies the connection to the external system (e.g. your Stripe or bank link)
- externalId: The account ID at the external system

Both can be parameterized for template accounts (e.g. per-customer bank accounts). Use clear_account_linked_account to remove the link.

Use linked accounts for:

- Bank accounts (operating, holding, FBO, client money accounts)
- Payment processor accounts (Stripe, Adyen)
- Brokerage/custody accounts
- Any external system where transactions flow in

Do NOT use linked accounts for:

- Internal accounts (user balances, payables, income)
- Accounts that only receive internal transfers

## The Event/Bank Split Pattern

The standard way to implement reconciled flows is to split every money movement into two entry types:

1. The EVENT entry type — posted when the logical event occurs (customer action, card purchase, etc.). Does NOT touch the bank account. Instead, it moves money between internal accounts (e.g. customer balance → unsettled-transfers).

2. The BANK entry type — posted via reconcileTx when the bank confirms the transaction. Settles the unsettled-transfers account against the linked bank account with a tx reference.

Example — Wallet Load (customer adds funds):

Accounts needed:
assets/banks/operating (linked)
liabilities/customer-balances/company (template) — e-money balance
liabilities/unsettled-transfers/loads/company (template) — pending settlement

Step 1 — Event (posted immediately when customer initiates):
wallet_load:
liabilities/unsettled-transfers/loads/company:{{company_id}} -{{amount}}
liabilities/customer-balances/company:{{company_id}} {{amount}}

The customer sees their balance increase. The platform records an unsettled liability.

Step 2 — Bank (posted via reconcileTx when bank confirms):
wallet_load_bank:
liabilities/unsettled-transfers/loads/company:{{company_id}} {{amount}}
assets/banks/operating {{amount}}
tx: { externalId: "{{bank_tx_id}}" }

The bank transaction is reconciled. The unsettled transfer is cleared.

The unsettled-transfers account acts as a clearing account — its balance shows how much money is in-flight. When both entries are posted, it nets to zero for that load.

## Why Split, Not Single?

- The event happens immediately (user experience), but the bank confirms later (async).
- You can't post to a linked account without a tx reference. Splitting lets the event entry type work without bank data.
- Each entry type is simple (2-3 lines). A combined entry type would need to handle both sides and be harder to reason about.
- Unreconciled bank transactions are easy to find — they have no matching bank entry type yet.
- The unsettled-transfers balance tells you exactly how much money is in-flight at any point.

## The tx Field on Lines

Lines posting to a linked account must specify which external transaction they reconcile. Include tx when creating entry types with add_entry_type, or add it to existing lines with update_entry_line:

add_entry_type({
type: "wallet_load_bank",
lines: [{
account: "assets/banks/operating",
amount: "{{amount}}",
currency: "USD",
tx: { externalId: "{{bank_tx_id}}" }
}, ...]
})

The tx.externalId matches the transaction ID from the external system. Use reconcileTx (not addLedgerEntry) to post entries with tx fields at runtime.

## Applying the Pattern to Other Flows

Every flow that touches a bank follows the same split:

wallet_withdrawal + wallet_withdrawal_bank
bill + bill_bank
reimbursement + reimbursement_bank
card_purchase + card_settlement (via clearing files)
investment_deposit_unload + investment_deposit_unload_bank

Returns follow the same pattern in reverse:
wallet_withdrawal_bank_return (bank return → re-credits unsettled)
reimbursement_bank_return

## Tags for Querying

Use set_entry_tags to categorize entry types by flow and to enable per-entity queries:
set_entry_tags(entryTypeId, [{ key: "flow", value: "wallet" }, { key: "service", value: "{{service}}" }, { key: "company", value: "{{company_id}}" }])

Or include tags when creating entry types atomically with add_entry_type. This lets you query "all wallet entries for company X" across both event and bank entry types.

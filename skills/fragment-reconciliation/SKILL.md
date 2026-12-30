---
name: fragment-reconciliation
description: "How to link ledger accounts to external financial systems in Schema JSON and reconcile transactions."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Reconciliation and Linked Accounts

Your ledger should track payments made by your product. To do this, represent every external account (bank accounts, payment processors) as a linked ledger account, and split every money movement into two entry types: one for the logical event, one for the bank reconciliation.

## Linked Accounts

A linked account connects a ledger account to an external financial system.
Add a `linkedAccount` object to the account in `chartOfAccounts.accounts`:

```json account
{
  "key": "assets",
  "type": "asset",
  "children": [
    {
      "key": "banks",
      "children": [
        {
          "key": "operating",
          "linkedAccount": {
            "linkId": "{{link_id}}",
            "externalId": "{{external_account_id}}"
          }
        }
      ]
    }
  ]
}
```

- `linkId` identifies the connection to the external system, such as your Stripe or bank link.
- `externalId` is the account ID at the external system.

Both can be parameterized for template accounts, such as per-customer bank accounts. Delete the `linkedAccount` object to remove the link.

Use linked accounts for:

- Bank accounts (operating, holding, FBO, client money accounts)
- Payment processor accounts (Stripe, Adyen)
- Brokerage and custody accounts
- Any external system where transactions flow in

Do not use linked accounts for:

- Internal accounts (user balances, payables, income)
- Accounts that only receive internal transfers

## The Event/Bank Split Pattern

The standard way to implement reconciled flows is to split every money movement into two entry types:

1. The event entry type is posted when the logical event occurs (customer action, card purchase). It does not touch the bank account. It moves money between internal accounts, such as customer balance to unsettled-transfers.

2. The bank entry type is posted with `reconcileTx` when the bank confirms the transaction. It settles the unsettled-transfers account against the linked bank account with a tx reference.

Example: a wallet load, where a customer adds funds.
These accounts are needed:

```json account
{
  "key": "liabilities",
  "type": "liability",
  "children": [
    {
      "key": "customer-balances",
      "children": [{ "key": "company", "template": true }]
    },
    {
      "key": "unsettled-transfers",
      "children": [
        {
          "key": "loads",
          "children": [{ "key": "company", "template": true }]
        }
      ]
    }
  ]
}
```

Step 1 is the event, posted immediately when the customer initiates.
The customer sees their balance increase. The platform records an unsettled liability.

```json entry
{
  "type": "wallet_load",
  "typeVersion": 1,
  "tags": [
    { "key": "flow", "value": "wallet" },
    { "key": "company", "value": "{{company_id}}" }
  ],
  "lines": [
    {
      "key": "unsettled",
      "account": {
        "path": "liabilities/unsettled-transfers/loads/company:{{company_id}}"
      },
      "amount": "-{{amount}}"
    },
    {
      "key": "balance",
      "account": {
        "path": "liabilities/customer-balances/company:{{company_id}}"
      },
      "amount": "{{amount}}"
    }
  ]
}
```

Step 2 is the bank entry, posted with `reconcileTx` when the bank confirms.
The bank transaction is reconciled. The unsettled transfer is cleared.

```json entry
{
  "type": "wallet_load_bank",
  "typeVersion": 1,
  "tags": [
    { "key": "flow", "value": "wallet" },
    { "key": "company", "value": "{{company_id}}" }
  ],
  "lines": [
    {
      "key": "unsettled",
      "account": {
        "path": "liabilities/unsettled-transfers/loads/company:{{company_id}}"
      },
      "amount": "{{amount}}"
    },
    {
      "key": "bank",
      "account": { "path": "assets/banks/operating" },
      "amount": "{{amount}}",
      "tx": { "externalId": "{{bank_tx_id}}" }
    }
  ]
}
```

The unsettled-transfers account acts as a clearing account. Its balance shows how much money is in flight. When both entries are posted, it nets to zero for that load.

## Why Split the Entry Type

- The event happens immediately (user experience), but the bank confirms later (async).
- You cannot post to a linked account without a tx reference. Splitting lets the event entry type work without bank data.
- Each entry type is simple (2 to 3 lines). A combined entry type would handle both sides and be harder to reason about.
- Unreconciled bank transactions are easy to find. They have no matching bank entry type yet.
- The unsettled-transfers balance tells you exactly how much money is in flight at any point.

## The tx Field on Lines

Lines posting to a linked account must specify which external transaction they reconcile.
Set `tx` on the line, as in the `wallet_load_bank` entry type above.
The `tx.externalId` matches the transaction ID from the external system.
Use `reconcileTx` (not `addLedgerEntry`) to post entries with `tx` fields at runtime.

## Applying the Pattern to Other Flows

Every flow that touches a bank follows the same split:

wallet_withdrawal + wallet_withdrawal_bank
bill + bill_bank
reimbursement + reimbursement_bank
card_purchase + card_settlement (via clearing files)
investment_deposit_unload + investment_deposit_unload_bank

Returns follow the same pattern in reverse:
wallet_withdrawal_bank_return (bank return re-credits unsettled)
reimbursement_bank_return

## Tags for Querying

Set `tags` on entry types to categorize them by flow and to enable per-entity queries.
Both `wallet_load` entry types above carry the tags `flow` and `company`.
This lets you query "all wallet entries for company X" across both event and bank entry types.
Tags can use parameters, such as `{ "key": "service", "value": "{{service}}" }`.
Adding tags to an entry type version that is already deployed needs a new version.

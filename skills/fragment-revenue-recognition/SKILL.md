---
name: fragment-revenue-recognition
description: "How to track earned revenue using pending and settled sub-accounts in Schema JSON, and drive periodic revenue sweep processes."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Revenue Recognition

## The Problem

When your platform earns revenue (interchange fees, FX fees, SaaS fees), the money is typically still sitting in a customer account, such as a client money account at your bank. It is earned, but has not been moved to your operating account yet.

You need to:

1. Record the revenue immediately when earned (for accurate P&L).
2. Track how much earned revenue is still in customer accounts (to drive a sweep).
3. Record when the revenue is actually moved to your operating account.

## Pending / Settled Sub-Accounts

Split every income and expense category into two sub-accounts:

```text
income/
  revenue/
    interchange/
      pending is earned but still in the customer account
      settled is swept into the platform operating account
    fx-fees/
      pending
      settled
    saas-fees/
      pending
      settled
expense/
  direct-costs/
    cashback/
      pending
      settled
```

The `interchange`, `fx-fees` and `cashback` branches as Schema JSON:

```json account
{
  "key": "income",
  "type": "income",
  "children": [
    {
      "key": "revenue",
      "children": [
        {
          "key": "interchange",
          "children": [{ "key": "pending" }, { "key": "settled" }]
        },
        {
          "key": "fx-fees",
          "children": [{ "key": "pending" }, { "key": "settled" }]
        }
      ]
    }
  ]
}
```

```json account
{
  "key": "expense",
  "type": "expense",
  "children": [
    {
      "key": "direct-costs",
      "children": [
        {
          "key": "cashback",
          "children": [{ "key": "pending" }, { "key": "settled" }]
        }
      ]
    }
  ]
}
```

## How It Works

### Step 1: Earn Revenue (posted with the event entry type)

When a card purchase happens, fees are booked to the pending sub-account.
Revenue is recognized immediately. The pending balance tells you how much revenue is earned but still sitting in customer accounts:

```json entry
{
  "type": "card_purchase",
  "typeVersion": 1,
  "lines": [
    {
      "key": "customer",
      "account": {
        "path": "liabilities/customer-balances/company:{{company_id}}"
      },
      "amount": "{{gross_amount}}"
    },
    {
      "key": "unsettled",
      "account": { "path": "liabilities/unsettled-transfers/card-spend" },
      "amount": "-{{gross_amount}} - {{fx_fee}} - {{interchange}}"
    },
    {
      "key": "interchange",
      "account": { "path": "income/revenue/interchange/pending" },
      "amount": "{{interchange}}"
    },
    {
      "key": "fx-fee",
      "account": { "path": "income/revenue/fx-fees/pending" },
      "amount": "{{fx_fee}}"
    }
  ]
}
```

### Step 2: Sweep Revenue (periodic process)

A separate process (daily, weekly) reads the pending balance and initiates a money movement from the client money account to the operating account.
This entry moves the amount from pending to settled.
The actual bank transfer is a separate bank entry type that reconciles against the operating account.
The pending balance drives the sweep. It tells the process exactly how much to move.

```json entry
{
  "type": "settle_income_interchange",
  "typeVersion": 1,
  "lines": [
    {
      "key": "pending",
      "account": { "path": "income/revenue/interchange/pending" },
      "amount": "-{{amount}}"
    },
    {
      "key": "settled",
      "account": { "path": "income/revenue/interchange/settled" },
      "amount": "{{amount}}"
    }
  ]
}
```

### Step 3: Reconcile the Bank Transfer

Both bank accounts are linked accounts, so each line carries a `tx`:

```json entry
{
  "type": "settle_income_interchange_bank",
  "typeVersion": 1,
  "lines": [
    {
      "key": "operating",
      "account": { "path": "assets/banks/operating:{{account_id}}" },
      "amount": "{{amount}}",
      "tx": { "externalId": "{{bank_tx_id}}" }
    },
    {
      "key": "cma",
      "account": { "path": "assets/banks/cma:{{cma_account_id}}" },
      "amount": "-{{amount}}",
      "tx": { "externalId": "{{cma_tx_id}}" }
    }
  ]
}
```

These accounts back the entries above:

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
          "template": true,
          "linkedAccount": {
            "linkId": "{{link_id}}",
            "externalId": "{{operating_external_id}}"
          }
        },
        {
          "key": "cma",
          "template": true,
          "linkedAccount": {
            "linkId": "{{link_id}}",
            "externalId": "{{cma_external_id}}"
          }
        }
      ]
    }
  ]
}
```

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
      "children": [{ "key": "card-spend" }]
    }
  ]
}
```

## Why This Matters

- P&L is accurate in real time. Revenue is recognized when earned, and the sweep does not change it.
- The pending balance is a concrete operational metric: "we have X in earned revenue to sweep".
- Auditors can verify that pending + settled = total revenue earned.
- Expenses work the same way, such as cashback earned by customers but not yet paid out.

## Applying to Expenses

The same pattern works for expenses like cashback:

```json entry
{
  "type": "cashback",
  "typeVersion": 1,
  "lines": [
    {
      "key": "customer",
      "account": {
        "path": "liabilities/customer-balances/company:{{company_id}}"
      },
      "amount": "{{amount}}"
    },
    {
      "key": "pending",
      "account": { "path": "expense/direct-costs/cashback/pending" },
      "amount": "{{amount}}"
    }
  ]
}
```

```json entry
{
  "type": "settle_expense_cashback",
  "typeVersion": 1,
  "lines": [
    {
      "key": "pending",
      "account": { "path": "expense/direct-costs/cashback/pending" },
      "amount": "-{{amount}}"
    },
    {
      "key": "settled",
      "account": { "path": "expense/direct-costs/cashback/settled" },
      "amount": "{{amount}}"
    }
  ]
}
```

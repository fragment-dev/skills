<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Revenue Recognition

## The Problem

When your platform earns revenue (interchange fees, FX fees, SaaS fees, etc.), the money is typically still sitting in a customer account (e.g. a client money account at your bank). It's earned, but hasn't been moved to your operating account yet.

You need to:

1. Record the revenue immediately when earned (for accurate P&L)
2. Track how much earned revenue is still in customer accounts (to drive a sweep)
3. Record when the revenue is actually moved to your operating account

## Pending / Settled Sub-Accounts

Split every income and expense category into two sub-accounts:

income/
revenue/
interchange/
pending — earned but still in customer account
settled — swept into platform operating account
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

## How It Works

### Step 1: Earn Revenue (posted with the event entry type)

When a card purchase happens, fees are booked to the pending sub-account:

card_purchase:
liabilities/customer-balances/company:{{company_id}} {{gross_amount}}
liabilities/unsettled-transfers/card-spend/... -{{gross_amount}} - {{fx_fee}} - {{interchange}}
income/revenue/interchange/pending {{interchange}}
income/revenue/fx-fees/pending {{fx_fee}}

Revenue is recognized immediately. The pending balance tells you how much revenue is earned but still sitting in customer accounts.

### Step 2: Sweep Revenue (periodic process)

A separate process (daily, weekly) reads the pending balance and initiates a money movement from the client money account to the operating account:

settle_income_interchange:
income/revenue/interchange/pending -{{amount}}
income/revenue/interchange/settled {{amount}}

This entry moves the amount from pending to settled. The actual bank transfer is a separate bank entry type that reconciles against the operating account.

The pending balance drives the sweep — it tells the process exactly how much to move.

### Step 3: Reconcile the Bank Transfer

settle_income_interchange_bank:
assets/banks/operating:{{account_id}} {{amount}}
tx: { externalId: "{{bank_tx_id}}" }
assets/banks/cma:{{cma_account_id}} -{{amount}}
tx: { externalId: "{{cma_tx_id}}" }

## Why This Matters

- P&L is accurate in real time (revenue recognized when earned, not when swept)
- The pending balance is a concrete operational metric: "we have X in earned revenue to sweep"
- Auditors can verify: pending + settled = total revenue earned
- Expenses work the same way (cashback earned by customers but not yet paid out)

## Applying to Expenses

The same pattern works for expenses like cashback:

cashback:
liabilities/customer-balances/company:{{company_id}} {{amount}}
expense/direct-costs/cashback/pending {{amount}}

settle_expense_cashback:
expense/direct-costs/cashback/pending -{{amount}}
expense/direct-costs/cashback/settled {{amount}}

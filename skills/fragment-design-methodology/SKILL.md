---
name: fragment-design-methodology
description: "Choose Payment Types for Fragment transfers and ledger entries for external providers. Verify the resulting balances in a scenario."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Schema Design Methodology

This guide explains how to design a Schema from scratch. Work iteratively, one funds flow at a time.

## Work Flow-by-Flow

Choose one small business event and one observable balance outcome with the user, such as the fees earned on a purchase.
In a payments-enabled workspace, use Fragment Payments for collections and payouts unless the user specifies another provider. A request to pay a seller by ACH identifies a recipient and a rail. The provider is still unspecified. If payments are disabled, record the external provider’s transfers with ordinary ledger entries.

1. Agree on the event, example amounts, and expected balances.
2. In a payments-enabled workspace, choose a Payment Type for each Fragment transfer. Identify the accounts and ordinary ledger entries needed for the remaining business events.
3. Create a scenario using concrete amounts and identifiers.
4. Validate the Schema and simulate each meaningful step.
5. Show the accounts, entries, and resulting balances together for review.

Extend the model after the user agrees on the next flow.
The [coding-agent quickstart](https://fragment.dev/skills/quickstart.md) defines publication and integration checkpoints.

## Choose a Fragment Payment Type

Define one Payment Type in `payments.types` for payments that share the same rail, direction, origin and accounting. Give it a business name in `type` and define its ledger postings in `accounting`. The examples show the `payment` field. An omitted `origin` means `originated`. If the requested direction or rail falls outside these combinations, explain the limitation.

Use an originated card pay-in when your business charges a card. In the Delivery Service example, `order_payment` collects $100 from the customer. At settlement, $96.80 reaches the Payment Account and $3.20 posts as a processing fee. Refunds and disputes belong to the original payment. [Complete card pay-in definition](https://fragment.dev/docs/make-payments#payment-type)

```json snippet
{ "direction": "payin", "rails": ["card"], "amount": "{{amount}}" }
```

Use an originated ACH payout when your business sends money to a recipient’s bank account. Delivery Service uses `pay_merchant` to pay the merchant $70. At initiation, $70.68 leaves the Payment Account, including the example’s $0.68 fee. [Complete ACH payout definition](https://fragment.dev/docs/make-payments#send-a-payout)

```json snippet
{ "direction": "payout", "rails": ["ach"], "amount": "{{amount}}" }
```

Use a received ACH pay-in when a payer sends an ACH credit to your Payment Route. For example, a wholesaler sends $6,000 to pay an invoice. The sender sets the amount, so omit `amount`. The Route Type in `payments.routeTypes` handles the receipt. Reconcile it to a received Payment Type such as `invoice_payment` to clear the receivable. The scenario simulator covers the two originated types. Received ACH and reconciliation are outside its scope. [Complete Route Type and received Payment Type definitions](https://fragment.dev/docs/receive-payments)

```json snippet
{ "direction": "payin", "origin": "received", "rails": ["ach"] }
```

In the Delivery Service scenario, `allocate_order` assigns $70 to the merchant between collection and payout. That allocation changes a liability while cash stays put. In `scenes[].payments`, give the collection and payout distinct `ik` values and reference their Payment Types. Use `eventType: "payment"` for their lifecycle events and `eventType: "entry"` for `allocate_order`. [Runnable collection, allocation and payout](https://fragment.dev/skills/mcp-guides/flows.md#collect-and-distribute-one-order)

## Modeling Your Financial Relationships

Your ledger models your financial relationship with every party you interact with economically: customers, banks, payment providers, merchants, card networks. Asset and liability accounts represent these relationships. Income and expense accounts track your own P&L.

On the asset and liability side, you generally need three groups:

### 1. Cash Accounts (settled funds)

Represent money at your banks. Your bank owes you this balance, so it is an asset.

assets/banks/operating is your operating bank account.
assets/banks/client-money-accounts/cma (template, linked) holds customer segregated accounts.

These are typically linked accounts with tx reconciliation. Their balances should match your bank statements.

### 2. Receivables (they owe you)

Track money owed to you by customers, payment processors, or other partners.

assets/receivables/customer (template) is what a customer owes you, such as an invoice payment.
assets/receivables/forex-broker is what an FX broker owes you for settlement.

Receivable balances decrease as payments arrive. A non-zero balance means money is outstanding.

### 3. Customer Balances and Payables (you owe them)

Represent what you owe to customers, merchants, card networks, and vendors.

liabilities/customer-balances/company (template) is the e-money balance you owe customers.
liabilities/unsettled-transfers/loads/company (template) is what you owe while a load is pending.
liabilities/card-payables/captured is what you owe the card network for settlements.
liabilities/payables/merchant (template) is what you owe merchants for services.

If you broker a multi-participant flow (such as a bill payment platform connecting customers and vendors), you have both: an asset (the customer owes you) and a liability (you owe the vendor).

## Customer Balance Structure

Use separate balances for product states the user needs to inspect or authorize against.
The [balance-state principles](https://fragment.dev/skills/mcp-guides/patterns.md#customer-balance-structure) cover available, pending, and reserved funds.

## One Entry Per Product Step

When another provider moves the money, define an entry in `ledgerEntries.types` for each provider event that changes a balance. An external bank transfer can change balances at each of these steps.

1. Customer initiates a payment. The entry moves balance from available to unsettled.
2. You initiate the payment at your bank or provider. The entry records the outgoing transfer.
3. Bank confirms the payment. The bank entry type reconciles with a tx reference.
4. Bank returns the payment. A reverse entry type re-credits the unsettled account.

Give each step its own entry type, for these reasons:

- The steps happen at different times.
- They may have different parameters.
- They need to be independently queryable and reversible.
- Bank reconciliation requires its own entry type with tx references.

## Naming Entry Types

Entry type names are the primary way you scan the ledger, and the name is the only grouping entry types get. There are no folders. A common prefix groups entries that record an external provider’s lifecycle.

card_authorization
card_settlement
card_refund
card_reversal

ach_initiation
ach_settlement
ach_return

The prefix acts as a lightweight namespace. Keep `ledgerEntries.types` sorted alphabetically by `type` in the JSON. Shared prefixes then form contiguous groups in the designer.

## Entry Tags

Use tags to attach metadata to entry types for querying and reporting.
Do not add `groups` to a Schema saved through MCP. Use tags for shared business references.

Tags add metadata labels to individual entries. Use them to slice entries by attributes that are not part of your account structure and to tie entries from a multi-step process together under a shared value:

- Use `{"key": "provider", "value": "stripe"}` for the provider or `{"key": "rail", "value": "ach"}` for the rail.
- Invoice reference: `{"key": "invoice_id", "value": "{{invoice_id}}"}` on all entries related to the same invoice
- Product line: `{"key": "product", "value": "card"}` or `{"key": "product", "value": "transfer"}`
- Multi-step flow: `{"key": "ach_transfer", "value": "{{transfer_id}}"}` on the initiation and settlement entry types, so the whole lifecycle is queryable as a unit

Set tags in the `tags` array of the entry type. Adding tags to an entry type version that is already deployed needs a new version. See [schema evolution](https://fragment.dev/skills/mcp-guides/schema-evolution.md).

## Clearing and Reconciliation

Use clearing accounts to track amounts that remain outstanding between events.
See [clearing principles](https://fragment.dev/skills/mcp-guides/patterns.md#clearing--pending-transactions) for settlement and availability decisions.
See [reconciliation](https://fragment.dev/skills/mcp-guides/reconciliation.md) for matching ledger records against external bank transactions.

## Apply the Design with MCP

MCP tools operate on one project identified by its `schemaKey`.
Confirm the project with the user before editing and reuse its key for every call.
You edit the whole Schema as JSON, and [Ledger Fundamentals](https://fragment.dev/skills/mcp-guides/basics.md#edit-a-schema-through-mcp) describes the loop.

1. Call `select_project` to list projects, or `create_project` for an approved new project.
2. Call `export_schema` with `source: "draft"` to read the Schema JSON.
3. Add the accounts, Payment Types and ledger entry types for the selected event. Send the whole document to `save_schema_draft`.
4. Call `verify_schema`. Fix schema or Flow errors in `errors` and save again. Check `scenarioErrors` against the outcomes the user asked to model.
5. Add a scenario to `scenes`, save, and read its results with `get_scenario` and `get_balances_at_step`.
6. Show the model and simulation results before you call `deploy_project`.

`create_project` takes `schemaKey` and either `example` or `schema`, never both.
`schema` imports Schema JSON, such as `export_schema` output. `example` copies a built-in example.
It stores an initial version, so obtain approval before creating the hosted project.
Use the [example catalog](https://fragment.dev/skills/mcp-guides/example-schemas.md) to select relevant accounting definitions.
For the CLI workflow, follow the canonical quickstart instead.

This wallet uses an external provider for deposits and withdrawals. The following accounts and entry types record that provider’s transfers.
The withdrawal has a postcondition that rejects an overdraft. Save them together with the scenario in the next section.
They assume `chartOfAccounts.defaultConsistencyConfig` sets `totalBalanceUpdates` to `strong`, as in the Delivery Service Schema in [Ledger Fundamentals](https://fragment.dev/skills/mcp-guides/basics.md#a-complete-small-schema).

```json account
{
  "key": "assets",
  "type": "asset",
  "children": [{ "key": "banks", "children": [{ "key": "user-cash" }] }]
}
```

```json account
{
  "key": "liabilities",
  "type": "liability",
  "children": [
    {
      "key": "users",
      "template": true,
      "consistencyConfig": { "totalBalanceUpdates": "strong" }
    }
  ]
}
```

```json entry
{
  "type": "user_deposit",
  "typeVersion": 1,
  "lines": [
    {
      "key": "cash",
      "account": { "path": "assets/banks/user-cash" },
      "amount": "{{amount}}"
    },
    {
      "key": "user",
      "account": { "path": "liabilities/users:{{user_id}}" },
      "amount": "{{amount}}"
    }
  ]
}
```

```json entry
{
  "type": "user_withdrawal",
  "typeVersion": 1,
  "conditions": [
    {
      "account": { "path": "liabilities/users:{{user_id}}" },
      "postcondition": { "totalBalance": { "gte": "0" } }
    }
  ],
  "lines": [
    {
      "key": "cash",
      "account": { "path": "assets/banks/user-cash" },
      "amount": "-{{amount}}"
    },
    {
      "key": "user",
      "account": { "path": "liabilities/users:{{user_id}}" },
      "amount": "-{{amount}}"
    }
  ]
}
```

## Deep Nesting vs Flat Structures

Template accounts can nest as deep as your product hierarchy requires. A marketplace with organizations, teams, projects, and individual tasks might need 5+ template levels:

liabilities/org:{{org_id}}/funds/team:{{team_id}}/funds/project:{{proj_id}}/study:{{study_id}}/task:{{task_id}}/reserved

Use deep nesting when:

- Your product has a natural hierarchy (org, team, project, task).
- You need balances at each level (org available, team available, project budget, task reserved).
- Authorization happens at specific levels (such as postconditions on team available balance).

Keep it flatter when:

- You only need the leaf balance (no intermediate rollups).
- The hierarchy exists for organization and never for authorization.

## Budget Reservations

Model funds earmarked for future spending with separate reserved balances.
The [reservation principles](https://fragment.dev/skills/mcp-guides/patterns.md#budget-reservations) cover reservation, consumption, and cancellation.

## Testing with Scenarios

Scenarios simulate transactions against your Schema to verify balances.
A scenario is an entry in the top-level `scenes` array. It has a `name` and an ordered list of `events`.
Each event of type `entry` names an `entry.type` and `entry.typeVersion`, and sets `entry.parameters` as strings.
An optional `description` labels the step. Steps start at 1.

This scenario uses the entry types above. It deposits $100, withdraws $30, then tries to withdraw $200:

```json scene
{
  "name": "Wallet deposit and withdrawal",
  "events": [
    {
      "eventType": "entry",
      "description": "The customer deposits $100",
      "entry": {
        "type": "user_deposit",
        "typeVersion": 1,
        "parameters": { "user_id": "customer", "amount": "10000" }
      }
    },
    {
      "eventType": "entry",
      "description": "The customer withdraws $30",
      "entry": {
        "type": "user_withdrawal",
        "typeVersion": 1,
        "parameters": { "user_id": "customer", "amount": "3000" }
      }
    },
    {
      "eventType": "entry",
      "description": "The customer tries to withdraw $200 and is rejected",
      "entry": {
        "type": "user_withdrawal",
        "typeVersion": 1,
        "parameters": { "user_id": "customer", "amount": "20000" }
      }
    }
  ]
}
```

Add this object to `scenes`, send the whole Schema to `save_schema_draft`, then read the results:

1. Call `get_scenario` with only `schemaKey`. It lists each scenario as `id`, `name` and `steps`.
2. Call `get_scenario` with `scenarioId` to read the events. It returns `stepIndex`, `eventId`, `entryTypeKey` and `parameters` for each step.
3. Call `get_balances_at_step` with `scenarioId` and a 1-based `stepIndex`. Omit `stepIndex` to read the final step.
4. Read `balances` for the account balances. They include valid entries only.
5. Read `errors` for each invalid event, its step, and the reasons it did not post.

Scenario IDs change on every save, so list them again after each save.
`accountPath` limits `balances` to one account path prefix, such as `assets/banks`. It does not filter `errors`.

Expected results for the scenario above:

```text
Step 1: user_deposit {user_id: "customer", amount: "10000"}
-> banks/user-cash: 10000, users:customer: 10000

Step 2: user_withdrawal {user_id: "customer", amount: "3000"}
-> banks/user-cash: 7000, users:customer: 7000

Step 3: user_withdrawal {user_id: "customer", amount: "20000"}
-> rejected, balances stay at 7000
```

A save drops a scenario event whose `entry.type` and `entry.typeVersion` do not exist in the same Schema.
If a step is missing after a save, check that the entry type is in `ledgerEntries.types`.

The CLI reads the same JSON from a local file:

```bash
fragment verify-schema --path <schema-file>
fragment print-schema --path <schema-file>
fragment simulate-scenario --path <schema-file> --scenario "<scenario-name>" --step 1
```

`--scenario` takes the scenario name. Step 0 is not allowed.
Show the posting lines and balance tree in the conversation, then explain the changes.
Review the Schema and its scenario results together before proposing publication or application changes.
Run `fragment simulate-scenario --help` for command options.

### Verify a payment scenario

Agree on the external transfers, fees and any rejection the user wants to demonstrate. Put each payment, refund and dispute in the draft with its own identity. Save the entire draft with `save_schema_draft` and obtain its current scenario ID from `get_scenario`.

Call `verify_schema` and compare each item in `scenarioErrors` with the intended sequence. For example, a $30 refund followed by an $80 request against a $100 order should yield `payment_refund_amount_too_large` on the $80 request. Check the payment IK, refund IK and one-based step. Call `get_balances_at_step` immediately before and at that step. Cash and liability balances should match exactly. A subsequent $20 refund should succeed and reduce each by $20. Preserve the deliberately rejected request when all these checks pass. Investigate unexpected outcomes, including blocked steps whose prerequisite failed. [Payment Scenarios](https://fragment.dev/skills/mcp-guides/payment-scenarios.md)

### What to Check

- All steps succeed, except intentional rejection tests such as overdrafts. In MCP, `get_balances_at_step` lists each rejected step in `errors`.
- Final balances match product expectations.
- For wallets, total cash equals the sum of all user balances plus income.
- No account goes unexpectedly negative.
- Edge cases work: zero amounts, and the same user in multiple roles.

### Update scenarios after schema changes

When you change an account or entry type, existing scenarios may break:

- Adding a linked account (`linkedAccount`) adds new required parameters (`link_id`, `external_id`, tx `external_id`) to every entry type that posts to that account. Every scenario event using those entry types fails with "All parameters must be filled in."
- Adding or renaming parameters in entry type lines leaves existing scenario events without the new parameters.
- Adding entry conditions may cause previously valid steps to be rejected.

Find broken events with `get_balances_at_step` for each scenario, and read its `errors`.
Then edit `entry.parameters` in the affected events of `scenes`, and save the Schema again.
For example, after linking a bank account, add the new parameters to each event that uses the entry type:

```json snippet
{
  "bank_link_id": "link-1",
  "bank_account_id": "acct-1",
  "bank_transaction_id": "tx-1"
}
```

### Amounts

All amounts are integer minor units as strings. These examples use USD's two decimal places:

- $100.00 is `"10000"`
- $0.50 is `"50"`
- $1,234.56 is `"123456"`

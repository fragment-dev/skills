<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Schema Design Methodology

This guide explains how to think about designing a schema from scratch. The key principle: work iteratively, one funds flow at a time.

## Work Flow-by-Flow

Choose one small business event and one observable balance outcome with the user.
For a payments flow, start with one step, such as recording the liabilities and fees from a purchase.

1. Agree on the event, example amounts, and expected balances.
2. Identify the accounts and entry types required for that event.
3. Create a scenario using concrete amounts and identifiers.
4. Validate the schema and simulate each meaningful step.
5. Show the accounts, entries, and resulting balances together for review.

Extend the model after the user agrees on the next flow.
The [coding-agent quickstart](https://fragment.dev/skills/quickstart.md) defines publication and integration checkpoints.

## Modeling Your Financial Relationships

Your ledger models your financial relationship with every party you interact with economically — customers, banks, payment providers, merchants, card networks. Asset and liability accounts represent these relationships. Income and expense accounts track your own P&L.

On the asset and liability side, you generally need three groups:

### 1. Cash Accounts (settled funds)

Represent money at your banks. Your bank owes you this balance — it's an asset.

assets/banks/operating — Your operating bank account
assets/banks/client-money-accounts/cma (template, linked) — Customer segregated accounts

These are typically linked accounts with tx reconciliation. Their balances should match your bank statements.

### 2. Receivables (they owe you)

Track money owed to you by customers, payment processors, or other partners.

assets/receivables/customer (template) — Customer owes you (e.g. invoice payment)
assets/receivables/forex-broker — FX broker owes you settlement

Receivable balances decrease as payments arrive. A non-zero balance means money is outstanding.

### 3. Customer Balances and Payables (you owe them)

Represent what you owe — to customers, merchants, card networks, vendors.

liabilities/customer-balances/company (template) — You owe customers their e-money balance
liabilities/unsettled-transfers/loads/company (template) — You owe because a load is pending
liabilities/card-payables/captured — You owe the card network for settlements
liabilities/payables/merchant (template) — You owe merchants for services

If you broker a multi-participant flow (e.g. a bill payment platform connecting customers and vendors), you'll have both: an asset (customer owes you) and a liability (you owe the vendor).

## Customer Balance Structure

Use separate balances for product states the user needs to inspect or authorize against.
The [balance-state principles](https://fragment.dev/skills/mcp-guides/patterns.md#customer-balance-structure) cover available, pending, and reserved funds.

## One Entry Per Product Step

Post an entry for each step in your product flow that changes a balance:

1. Customer initiates a payment → entry moves balance from available to unsettled
2. You initiate the payment at your bank/provider → entry records the outgoing transfer
3. Bank confirms the payment → bank entry type reconciles with tx reference
4. Payment is returned by the bank → reverse entry type re-credits the unsettled account

Don't combine multiple steps into one entry type. Each step should be its own entry type because:

- They happen at different times
- They may have different parameters
- They need to be independently queryable and reversible
- Bank reconciliation requires its own entry type with tx references

## Naming Entry Types

Entry type names are the primary way you scan the ledger, and the name is the only grouping entry types get — there are no folders. Give entries that share a purpose a common prefix so related entries read as a group:

card_authorization
card_settlement
card_refund
card_reversal

ach_initiation
ach_settlement
ach_return

The prefix acts as a lightweight namespace. The `sort_entries` tool reorders the entry list alphabetically, which turns shared prefixes into visible, contiguous groups. Projects created from scratch stay sorted as you add entries; run `sort_entries` on an existing project to adopt the same ordering.

## Entry Tags

Use tags to attach metadata to entry types for querying and reporting.

MCP designer tools do not accept groups. Use tags for shared business references when modeling through those tools.
`remove_entry_fields` can remove groups from an imported schema.

**Tags** add metadata labels to individual entries. Use them both to slice entries by attributes that aren't part of your account structure and to tie entries from a multi-step process together under a shared value:

- Payment rail: `{key: "rail", value: "stripe"}` or `{key: "rail", value: "ach"}`
- Invoice reference: `{key: "invoice_id", value: "{{invoice_id}}"}` on all entries related to the same invoice
- Product line: `{key: "product", value: "card"}` or `{key: "product", value: "transfer"}`
- Multi-step flow: `{key: "ach_transfer", value: "{{transfer_id}}"}` on the initiation and settlement entry types, so the whole lifecycle is queryable as a unit

Tags can be set at entry type creation or updated later.

## Clearing and Reconciliation

Use clearing accounts to track amounts that remain outstanding between events.
See [clearing principles](https://fragment.dev/skills/mcp-guides/patterns.md#clearing--pending-transactions) for settlement and availability decisions.
See [reconciliation](https://fragment.dev/skills/mcp-guides/reconciliation.md) for matching ledger records against external bank transactions.

## Apply the Design with MCP

MCP designer tools operate on one project identified by its `schemaKey`.
Confirm the project with the user before editing and reuse its key for every call.

1. Use `select_project` to list existing projects, or `create_project` for an approved new project.
2. Use `get_schema` to inspect account IDs and entry definitions.
3. Use `add_account` and `add_entry_type` to model the selected event.
4. Run `verify_schema`, then add a scenario and inspect its trace with `get_scenario`.
5. Show the model and simulation results before proposing publication with `deploy_project`.

`create_project` can import canonical schema JSON or a built-in example; those options are mutually exclusive.
It stores an initial version, so obtain approval before creating the hosted project.
Use the [example catalog](https://fragment.dev/skills/mcp-guides/example-schemas.md) to select relevant accounting definitions.
For the CLI workflow, follow the canonical quickstart instead.

## Deep Nesting vs Flat Structures

Template accounts can nest as deep as your product hierarchy requires. A marketplace with organizations, teams, projects, and individual tasks might need 5+ template levels:

liabilities/org:{{org_id}}/funds/team:{{team_id}}/funds/project:{{proj_id}}/study:{{study_id}}/task:{{task_id}}/reserved

Use deep nesting when:

- Your product has a natural hierarchy (org → team → project → task)
- You need balances at each level (org available, team available, project budget, task reserved)
- Authorization happens at specific levels (e.g. postconditions on team available balance)

Keep it flatter when:

- You only need the leaf balance (no intermediate rollups)
- The hierarchy is purely for organization, not authorization

## Budget Reservations

Model funds earmarked for future spending with separate reserved balances.
The [reservation principles](https://fragment.dev/skills/mcp-guides/patterns.md#budget-reservations) cover reservation, consumption, and cancellation.

## Testing with Scenarios

Scenarios simulate transactions against your schema to verify balances.

### CLI workflow

Create a named scenario in the schema's `scenes` array alongside its account and entry definitions.
Use concrete identifiers and amounts from the agreed business example.
Validate, inspect the schema, and simulate each meaningful step:

```bash
fragment verify-schema --path <schema-file>
fragment print-schema --path <schema-file>
fragment simulate-scenario --path <schema-file> --scenario "<scenario-name>" --step 1
```

Steps start at 1. Step 0 is not allowed.
Show the command's posting lines and balance tree in the conversation, then explain the changes.
Review the schema and its scenario results together before proposing publication or application changes.
Run `fragment simulate-scenario --help` for command options.

### MCP designer workflow

1. Use `add_scenario` with a descriptive name.
2. Use `add_event_to_scenario` for each transaction, providing the entry type ID and parameters.
3. Use `get_scenario` to inspect the simulation trace.
4. Verify that every step is valid and its balances match expectations.

### Example

The USD scenario below records a $100 deposit and a $30 withdrawal.
Cash equals the customer's balance after each event:

```text
Step 1: user_deposit {user_id: "alice", amount: "10000"}
-> banks/user-cash: 10000, users:alice: 10000

Step 2: user_withdrawal {user_id: "alice", amount: "3000"}
-> banks/user-cash: 7000, users:alice: 7000
```

### What to Check

- All steps succeed (or show `isValid: true` in MCP), except intentional rejection tests such as overdrafts.
- Final balances match product expectations
- For wallets: total cash = sum of all user balances + income
- No account goes unexpectedly negative
- Edge cases: zero amounts, same user in multiple roles

### Update scenarios after schema changes

When you change an account or entry type, existing scenarios may break:

- Adding a linked account (linkedAccount) adds new required parameters (link_id, external_id, tx external_id) to every entry type that posts to that account. All scenario events using those entry types will fail with "All parameters must be filled in."
- Adding or renaming parameters in entry type lines means existing scenario events are missing the new parameters.
- Adding entry conditions may cause previously valid steps to be rejected.

For local schemas, update the affected scenario parameters and rerun validation and simulation.
In MCP, use `get_invalid_scenario_events` to find broken events across scenarios, grouped by entry type.

Use `bulk_set_event_parameters` to update parameters across all scenario events using one entry type.
For example, after linking a bank account:

```javascript
bulk_set_event_parameters({
  entryTypeId: '...',
  parameters: {
    bank_link_id: 'link-1',
    bank_account_id: 'acct-1',
    bank_transaction_id: 'tx-1',
  },
});
```

### Amounts

All amounts are integer minor units as strings. These examples use USD's two decimal places:

- $100.00 -> "10000"
- $0.50 -> "50"
- $1,234.56 -> "123456"

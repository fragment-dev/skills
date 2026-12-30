---
name: fragment-patterns
description: "Model custody, obligations, balance states, and financial events; choose detailed guides for consistency, currencies, reconciliation, and business patterns."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Ledger Design Principles

Use these principles to choose the accounting structure for the user's agreed flow.
Start with the [fundamentals](https://fragment.dev/skills/mcp-guides/basics.md) for account types and balancing.
The [design methodology](https://fragment.dev/skills/mcp-guides/design-methodology.md) explains how to build and test one flow with the user.

## Example schemas by use case

The [example schema catalog](https://fragment.dev/skills/mcp-guides/example-schemas.md) lists complete schemas for marketplaces, insurance billing, property accounting, and other use cases.
Each example includes accounts, entry types, and scenarios showing how the accounting works.
Use the catalog to find a relevant starting point, then adapt only the definitions needed for the agreed flow.

## Separate custody from obligations

Where money sits and who is entitled to it are separate questions.
A marketplace can hold cash in a bank asset while owing sellers balances recorded as liabilities.
Fees earned by the platform belong in income accounts.

| Question                               | Accounting idea                                          | Read more                                                                                      |
| -------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Where is the money held?               | Bank, processor, or other custody asset                  | [Reconciliation and linked accounts](https://fragment.dev/skills/mcp-guides/reconciliation.md) |
| Who is owed money?                     | Customer balances, seller payables, or other liabilities | [Account types](https://fragment.dev/skills/mcp-guides/basics.md#choose-account-types)         |
| What has the platform earned or spent? | Income and expense accounts                              | [Revenue recognition](https://fragment.dev/skills/mcp-guides/revenue-recognition.md)           |

## Customer Balance Structure

Represent states separately when they change how the product displays or authorizes funds.
A customer template can collect those states beneath one parent for aggregate balances:

```text
liabilities
└─ customers (template)
   ├─ available
   ├─ reserved
   └─ pending
```

The same structure as Schema JSON, to add to `chartOfAccounts.accounts`:

```json account
{
  "key": "liabilities",
  "type": "liability",
  "children": [
    {
      "key": "customers",
      "template": true,
      "children": [
        { "key": "available" },
        { "key": "reserved" },
        { "key": "pending" }
      ]
    }
  ]
}
```

Choose the nesting from the balances the product needs to query or authorize against.
See [account structure](https://fragment.dev/skills/mcp-guides/design-methodology.md#deep-nesting-vs-flat-structures) for hierarchy choices.
See [consistency and conditions](https://fragment.dev/skills/mcp-guides/consistency.md) for enforcing spending rules on those balances.

## Clearing / Pending Transactions

Record amounts in transit separately from settled cash.
A clearing balance represents an outstanding receivable or payable and returns to zero when that obligation clears.

| Product event                            | Accounting consequence                           |
| ---------------------------------------- | ------------------------------------------------ |
| Payment confirmed before bank settlement | Record processor-held funds or a receivable      |
| Funds settle                             | Move the asset from clearing to the bank account |
| Customer funds become spendable          | Move the obligation from pending to available    |

Settlement and availability can happen at different times.
Making funds available before settlement exposes the platform to failed-payment risk.
Use [reconciliation](https://fragment.dev/skills/mcp-guides/reconciliation.md) for external transaction matching and event-versus-bank entries.

## Budget Reservations

Reserve funds when an action commits money before the final outcome is known.
Separate available and reserved balances so commitments reduce what remains spendable.

| Event   | Balance change                                    |
| ------- | ------------------------------------------------- |
| Reserve | Available decreases; reserved increases           |
| Consume | Reserved decreases as the obligation is fulfilled |
| Cancel  | Unused reserved funds return to available         |

Use nonnegative conditions to prevent overspending.
An `eq 0` postcondition requires a reservation to be fully consumed or returned.
The [consistency guide](https://fragment.dev/skills/mcp-guides/consistency.md#entry-conditions-prepostconditions) covers the configuration and condition rules.

## Choose consistency for product decisions

Balances used to approve spending need consistency guarantees and entry conditions that enforce the product's rules.
Reporting balances can have different throughput and freshness needs.
Use [Consistency Configuration](https://fragment.dev/skills/mcp-guides/consistency.md) to choose balance, line, and condition settings.

## Keep currencies distinct

Balance each entry independently for each currency.
Conversions require accounting for what is owed and held on both sides of the exchange.
Use [Multi-Currency and Custom Currencies](https://fragment.dev/skills/mcp-guides/multi-currency.md) for currency modes, custom assets, and FX exposure.

## Separate earning from cash settlement

Earning a fee and moving that cash into an operating account are separate events.
Track unsettled and settled revenue when the product needs to know which earnings still require a cash movement.
Use [Revenue Recognition](https://fragment.dev/skills/mcp-guides/revenue-recognition.md) for the pending/settled structure and periodic sweeps.

## Apply business-specific details

Choose specialized accounting only when the selected business event needs it.
Use the following guides for their detailed account structures and entry examples:

| Need                                                   | Guide                                                                                |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Card authorization, capture, settlement, or returns    | [Card Issuing Pattern](https://fragment.dev/skills/mcp-guides/card-issuing.md)       |
| Receivables, invoice payments, advances, or write-offs | [B2B Invoicing and Receivables](https://fragment.dev/skills/mcp-guides/invoicing.md) |
| Complete schemas for different business use cases      | [Example schema catalog](https://fragment.dev/skills/mcp-guides/example-schemas.md)  |

A Fragment [Payment Type](https://fragment.dev/skills/mcp-guides/design-methodology.md#choose-a-fragment-payment-type) defines the entries that post during its lifecycle. When another provider executes the transfer, record its events with ordinary ledger entries.

## Review balances with the user

In MCP, read the account tree with `export_schema` and the scenario balances with `get_balances_at_step`.
In the CLI, preview the account structure with `fragment print-schema` and the scenario balances with `fragment simulate-scenario`.
Show the account tree and balance output directly in the conversation:

```bash
fragment print-schema --path <schema-file>
fragment simulate-scenario --path <schema-file> --scenario "<scenario-name>" --step 1
```

Use [scenario testing](https://fragment.dev/skills/mcp-guides/design-methodology.md#testing-with-scenarios) to compare intermediate balances with expectations.
Run `fragment print-schema --help` for printing options.

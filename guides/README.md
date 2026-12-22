<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Fragment Ledger design guides

Use these references to model accounts, entries, and scenarios for one agreed funds flow.
The accounting concepts apply to both CLI and MCP workflows. MCP examples edit the Schema as JSON with `export_schema` and `save_schema_draft`; CLI users follow the quickstart.
For application integration, use the [coding-agent quickstart](https://fragment.dev/skills/quickstart.md).

## Where to start

1. Read [Ledger Fundamentals](https://fragment.dev/skills/mcp-guides/basics.md) for account types, template paths, and balancing.
2. Use [Schema Design Methodology](https://fragment.dev/skills/mcp-guides/design-methodology.md) to choose one small event and expected balances.
3. Verify expected balances with [Testing with Scenarios](https://fragment.dev/skills/mcp-guides/design-methodology.md#testing-with-scenarios) before proposing publication.

Start the ledger-design section with [Ledger Design Principles](https://fragment.dev/skills/mcp-guides/patterns.md), then follow its links when the selected flow needs more detail.

## Fundamentals

- [Ledger Fundamentals](https://fragment.dev/skills/mcp-guides/basics.md): Edit a Schema as JSON through MCP, then account types, template paths, entry types, amount expressions, scenarios, and balancing rules.
- [Schema Design Methodology](https://fragment.dev/skills/mcp-guides/design-methodology.md): Choose Payment Types for Fragment transfers and ledger entries for external providers. Verify the resulting balances in a scenario.
- [Starting From an Example Use-Case Schema](https://fragment.dev/skills/mcp-guides/example-schemas.md): The built-in example schemas, how to pick one for the user's business, and how to instantiate a project from it.
- [Funds Flows](https://fragment.dev/skills/mcp-guides/flows.md): Confirm who pays whom and which accounts hold cash. Show how each scenario connects real payments to ledger entries.
- [Payment Scenarios](https://fragment.dev/skills/mcp-guides/payment-scenarios.md): Model card collections, ACH payouts, refunds and disputes in a draft. Inspect payment state, balances and rejected steps through MCP.

## Ledger design

- [Ledger Design Principles](https://fragment.dev/skills/mcp-guides/patterns.md): Model custody, obligations, balance states, and financial events; choose detailed guides for consistency, currencies, reconciliation, and business patterns.
- [Consistency Configuration](https://fragment.dev/skills/mcp-guides/consistency.md): How to configure strong vs eventual consistency for balances, lines, and entry conditions in Schema JSON.
- [Multi-Currency and Custom Currencies](https://fragment.dev/skills/mcp-guides/multi-currency.md): How to handle multiple currencies, custom assets (stocks, crypto), forex exposure, and the per-currency balancing rule in Schema JSON.
- [Reconciliation and Linked Accounts](https://fragment.dev/skills/mcp-guides/reconciliation.md): How to link ledger accounts to external financial systems in Schema JSON and reconcile transactions.
- [Card Issuing Pattern](https://fragment.dev/skills/mcp-guides/card-issuing.md): Auth holds, captures, settlements, and returns for debit and credit card programs, as Schema JSON.
- [B2B Invoicing and Receivables](https://fragment.dev/skills/mcp-guides/invoicing.md): Accounts receivable lifecycle, invoice aging, merchant advances, and bad debt write-offs, as Schema JSON.
- [Revenue Recognition](https://fragment.dev/skills/mcp-guides/revenue-recognition.md): How to track earned revenue using pending and settled sub-accounts in Schema JSON, and drive periodic revenue sweep processes.

## Maintaining a schema

- [Schema Evolution and Migrations](https://fragment.dev/skills/mcp-guides/schema-evolution.md): How to version entry types in Schema JSON, disable and archive accounts, and migrate historical data safely.

# Ledger design guides

- [Ledger Fundamentals](basics.md) — Edit a Schema as JSON through MCP, then account types, template paths, entry types, amount expressions, scenarios, and balancing rules.
- [Card Issuing Pattern](card-issuing.md) — Auth holds, captures, settlements, and returns for debit and credit card programs, as Schema JSON.
- [Consistency Configuration](consistency.md) — How to configure strong vs eventual consistency for balances, lines, and entry conditions in Schema JSON.
- [Schema Design Methodology](design-methodology.md) — Choose Payment Types for Fragment transfers and ledger entries for external providers. Verify the resulting balances in a scenario.
- [Starting From an Example Use-Case Schema](example-schemas.md) — The built-in example schemas, how to pick one for the user's business, and how to instantiate a project from it.
- [Funds Flows](flows.md) — Confirm who pays whom and which accounts hold cash. Show how each scenario connects real payments to ledger entries.
- [B2B Invoicing and Receivables](invoicing.md) — Accounts receivable lifecycle, invoice aging, merchant advances, and bad debt write-offs, as Schema JSON.
- [Multi-Currency and Custom Currencies](multi-currency.md) — How to handle multiple currencies, custom assets (stocks, crypto), forex exposure, and the per-currency balancing rule in Schema JSON.
- [Ledger Design Principles](patterns.md) — Model custody, obligations, balance states, and financial events; choose detailed guides for consistency, currencies, reconciliation, and business patterns.
- [Payment Scenarios](payment-scenarios.md) — Model card collections, ACH payouts, refunds and disputes in a draft. Inspect payment state, balances and rejected steps through MCP.
- [Reconciliation and Linked Accounts](reconciliation.md) — How to link ledger accounts to external financial systems in Schema JSON and reconcile transactions.
- [Revenue Recognition](revenue-recognition.md) — How to track earned revenue using pending and settled sub-accounts in Schema JSON, and drive periodic revenue sweep processes.
- [Schema Evolution and Migrations](schema-evolution.md) — How to version entry types in Schema JSON, disable and archive accounts, and migrate historical data safely.

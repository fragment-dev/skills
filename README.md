# Fragment skills

Agent skills for building ledger integrations with [Fragment](https://fragment.dev).

## Install

From your project directory, list the available skills or choose which ones to install.

```sh
npx skills add fragment-dev/skills --list
npx skills add fragment-dev/skills
```

For a first integration, install the quickstart. Its `references/` folder includes the ledger design guides.

```sh
npx skills add fragment-dev/skills --skill fragment-quickstart
```

## Skills

| Skill                                                      | Useful for                                                                |
| ---------------------------------------------------------- | ------------------------------------------------------------------------- |
| [fragment-quickstart](skills/fragment-quickstart/SKILL.md) | Set up Fragment, simulate a funds flow, and connect it to an application. |
| [fragment-basics](skills/fragment-basics/SKILL.md) | Edit a Schema as JSON through MCP, then account types, template paths, entry types, amount expressions, scenarios, and balancing rules. |
| [fragment-card-issuing](skills/fragment-card-issuing/SKILL.md) | Auth holds, captures, settlements, and returns for debit and credit card programs, as Schema JSON. |
| [fragment-consistency](skills/fragment-consistency/SKILL.md) | How to configure strong vs eventual consistency for balances, lines, and entry conditions in Schema JSON. |
| [fragment-design-methodology](skills/fragment-design-methodology/SKILL.md) | Choose Payment Types for Fragment transfers and ledger entries for external providers. Verify the resulting balances in a scenario. |
| [fragment-example-schemas](skills/fragment-example-schemas/SKILL.md) | The built-in example schemas, how to pick one for the user's business, and how to instantiate a project from it. |
| [fragment-flows](skills/fragment-flows/SKILL.md) | Confirm who pays whom and which accounts hold cash. Show how each scenario connects real payments to ledger entries. |
| [fragment-invoicing](skills/fragment-invoicing/SKILL.md) | Accounts receivable lifecycle, invoice aging, merchant advances, and bad debt write-offs, as Schema JSON. |
| [fragment-multi-currency](skills/fragment-multi-currency/SKILL.md) | How to handle multiple currencies, custom assets (stocks, crypto), forex exposure, and the per-currency balancing rule in Schema JSON. |
| [fragment-patterns](skills/fragment-patterns/SKILL.md) | Model custody, obligations, balance states, and financial events; choose detailed guides for consistency, currencies, reconciliation, and business patterns. |
| [fragment-payment-scenarios](skills/fragment-payment-scenarios/SKILL.md) | Model card collections, ACH payouts, refunds and disputes in a draft. Inspect payment state, balances and rejected steps through MCP. |
| [fragment-reconciliation](skills/fragment-reconciliation/SKILL.md) | How to link ledger accounts to external financial systems in Schema JSON and reconcile transactions. |
| [fragment-revenue-recognition](skills/fragment-revenue-recognition/SKILL.md) | How to track earned revenue using pending and settled sub-accounts in Schema JSON, and drive periodic revenue sweep processes. |
| [fragment-schema-evolution](skills/fragment-schema-evolution/SKILL.md) | How to version entry types in Schema JSON, disable and archive accounts, and migrate historical data safely. |

## Updates

Run `npx skills update` to update installed skills.

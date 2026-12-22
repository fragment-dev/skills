<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Ledger Fundamentals

A Fragment Schema defines accounts and entry types for your product's financial events.
The ledger records those events and tracks balances. Recording an entry does not move money through a payment provider.
In MCP you edit the whole Schema as one JSON document. It has the same format as the API `storeSchema` input.

## Edit a Schema through MCP

A saved draft replaces the whole content of the dashboard Schema Designer.
Start every edit from a fresh export, so you keep the changes a person made in the designer.

1. Call `select_project` to find the `schemaKey`. For a new Schema, call `create_project` first. The dashboard lists stored Schemas only, so a draft with no project is invisible.
2. Call `export_schema` with `source: "draft"`. It returns the live designer content as Schema JSON.
3. Change the JSON. Send the whole document to `save_schema_draft` in its `json` argument. Never start from a copy you read earlier in the conversation.
4. Call `verify_schema`. Fix each error in the JSON and save again.
5. Check behavior with scenarios. Call `get_scenario` to list scenario IDs, then `get_balances_at_step`.
6. Call `deploy_project` when the user approves.

`save_schema_draft` saves a draft to the history and replaces the designer content. It deploys nothing.
The Schema does not need to be valid to save. The response holds `id`, `created`, `author` and `schemaKey`, plus a `note` when no project exists for the key.

`export_schema` with `source: "draft"` fails while the draft has validation errors.
Then call `get_schema_draft` for the newest saved draft. It lacks designer edits made after the last save.
`list_schema_drafts` lists the draft history. `get_schema_draft` with an `id` reads one draft.

A scenario ID changes on every save. Call `get_scenario` without arguments after each save to read the current IDs.

`deploy_project` rejects a change to an entry type version or Payment type version that is already deployed.
Call `export_schema` with `source: "deployed"` and copy that version back into the draft unchanged.
Put the change in a new version of the type. [Schema evolution](https://fragment.dev/skills/mcp-guides/schema-evolution.md) shows how.

## A complete small Schema

This wallet Schema has a bank account, customer balances and fees.
It has two entry types and one scenario. The other guides add fragments to a Schema like this one.

```json schema
{
  "key": "wallet",
  "chartOfAccounts": {
    "defaultCurrency": { "code": "USD" },
    "defaultCurrencyMode": "single",
    "defaultConsistencyConfig": { "totalBalanceUpdates": "strong" },
    "accounts": [
      {
        "key": "assets",
        "type": "asset",
        "children": [{ "key": "banks", "children": [{ "key": "operating" }] }]
      },
      {
        "key": "liabilities",
        "type": "liability",
        "children": [{ "key": "customers", "template": true }]
      },
      {
        "key": "income",
        "type": "income",
        "children": [{ "key": "fees" }]
      }
    ]
  },
  "ledgerEntries": {
    "types": [
      {
        "type": "customer_deposit",
        "typeVersion": 1,
        "lines": [
          {
            "key": "bank",
            "account": { "path": "assets/banks/operating" },
            "amount": "{{amount}}"
          },
          {
            "key": "customer",
            "account": { "path": "liabilities/customers:{{customer_id}}" },
            "amount": "{{amount}}"
          }
        ]
      },
      {
        "type": "customer_withdrawal",
        "typeVersion": 1,
        "lines": [
          {
            "key": "bank",
            "account": { "path": "assets/banks/operating" },
            "amount": "-{{amount}} + {{fee}}"
          },
          {
            "key": "customer",
            "account": { "path": "liabilities/customers:{{customer_id}}" },
            "amount": "-{{amount}}"
          },
          {
            "key": "fee",
            "account": { "path": "income/fees" },
            "amount": "{{fee}}"
          }
        ]
      }
    ]
  },
  "scenes": [
    {
      "name": "Deposit then withdraw",
      "events": [
        {
          "eventType": "entry",
          "description": "The customer deposits $100",
          "entry": {
            "type": "customer_deposit",
            "typeVersion": 1,
            "parameters": { "customer_id": "customer", "amount": "10000" }
          }
        },
        {
          "eventType": "entry",
          "description": "The customer withdraws $30 and pays a $1 fee",
          "entry": {
            "type": "customer_withdrawal",
            "typeVersion": 1,
            "parameters": {
              "customer_id": "customer",
              "amount": "3000",
              "fee": "100"
            }
          }
        }
      ]
    }
  ]
}
```

Only `key` and `chartOfAccounts` are required. Optional top-level keys are `name`, `ledgerEntries`, `payments`, `scenes`, `flow` and `consistencyConfig`.
The guides label their JSON by where it goes. An `account` goes into `chartOfAccounts.accounts`, an `entry` into `ledgerEntries.types`, and a `scene` into `scenes`.

## Choose account types

Account types describe your platform's financial relationships and earnings.
Choose the type from the platform's perspective:

| Type      | Meaning                               | Examples                                                |
| --------- | ------------------------------------- | ------------------------------------------------------- |
| Asset     | Money held or owed to the platform    | Bank balances, receivables, loans                       |
| Liability | Money the platform owes another party | Customer balances, seller payables, unsettled transfers |
| Income    | Revenue earned by the platform        | Fees, commissions, interest                             |
| Expense   | Costs incurred by the platform        | Processing costs, cashback, bad debt                    |

A customer deposit increases both cash and the amount owed to that customer.
A seller balance is a liability because the platform owes that money to the seller.
Accounts form a tree. Only a root account sets `type`, and its children inherit it.

```text
assets
└─ banks
   └─ operating
liabilities
└─ sellers (template)
income
└─ fees
expense
└─ processing
```

## Template accounts

Regular accounts hold one shared balance. Template accounts create instances for individual customers, sellers, or other entities.
Set `"template": true` on the account and give its key no parameter. Put the parameter after the colon in entry paths.

| Location           | Example                                               |
| ------------------ | ----------------------------------------------------- |
| Account definition | `sellers`, with `template: true`, under `liabilities` |
| Entry line         | `liabilities/sellers:{{seller_id}}`                   |
| Runtime instance   | `liabilities/sellers:seller_a`                        |

Parameters never appear in account keys. Their names match the parameters supplied when posting an entry.
Nested templates each take their own instance suffix in the path `assets/receivables/customer:{{customer_id}}/invoice:{{invoice_id}}`.
Use nesting when the product needs balances at each level:

```json account
{
  "key": "assets",
  "type": "asset",
  "children": [
    {
      "key": "receivables",
      "children": [
        {
          "key": "customer",
          "template": true,
          "children": [{ "key": "invoice", "template": true }]
        }
      ]
    }
  ]
}
```

The [design methodology](https://fragment.dev/skills/mcp-guides/design-methodology.md) covers account structure and modeling decisions.

## Entry types and amounts

An entry type defines the lines posted together for one financial event.
Each line has a `key`, an `account` path and an `amount`. The `customer_deposit` entry type above records a customer deposit with two lines.

Amounts are integer minor units expressed as strings.
Currency precision determines their display value. For USD, `"10000"` means $100.00.

| Expression             | Meaning                         |
| ---------------------- | ------------------------------- |
| `{{amount}}`           | Parameter supplied when posting |
| `-{{amount}}`          | Decrease the account balance    |
| `{{amount}} - {{fee}}` | Subtract a parameterized fee    |

Entry types also support `description`, `tags` and `conditions`.
Remove a description by deleting the `description` key. Use tags for business references shared across entries, such as an order or transfer ID:

```json entry
{
  "type": "order_paid",
  "typeVersion": 1,
  "description": "Order {{order_id}} paid",
  "tags": [{ "key": "order_id", "value": "{{order_id}}" }],
  "lines": [
    {
      "key": "bank",
      "account": { "path": "assets/banks/operating" },
      "amount": "{{amount}}"
    },
    {
      "key": "customer",
      "account": { "path": "liabilities/customers:{{customer_id}}" },
      "amount": "{{amount}}"
    }
  ]
}
```

Conditions reject entries when required balances do not hold.
See [consistency and conditions](https://fragment.dev/skills/mcp-guides/consistency.md) for preconditions, postconditions, and balance consistency.
Do not add `groups` to a Schema saved through MCP. Use tags instead.

## Balance each entry

Every entry must satisfy the accounting equation for each currency independently:

```text
assets - liabilities = income - expenses
```

The equation applies to changes caused by the entry.
An asset and a liability can both increase by the same positive amount:

```text
Deposit:
  assets/banks/operating                 {{amount}}
  liabilities/customers:{{customer_id}}  {{amount}}

Check: amount - amount = 0 - 0
```

A withdrawal decreases both balances. A transfer between customers leaves the total liability unchanged:

```text
Withdrawal:
  assets/banks/operating                 -{{amount}}
  liabilities/customers:{{customer_id}}  -{{amount}}

Transfer:
  liabilities/customers:{{sender_id}}    -{{amount}}
  liabilities/customers:{{receiver_id}}   {{amount}}
```

Fees require an income line. In the `customer_withdrawal` entry type above, the customer loses the full amount and the bank sends the amount less the fee:

```text
Check: (-amount + fee) - (-amount) = fee - 0
```

Common balancing errors include:

- Giving opposite signs to the asset and liability lines of a deposit.
- Omitting the income line when recording a fee.
- Trying to balance one currency against another.

## Validate and test the model

Validate accounting rules, then simulate concrete events to check expected balances.
Keep the Schema and its scenarios together during review.

| Environment | Validate                                      | Inspect and simulate                                                                       |
| ----------- | --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| CLI         | `fragment verify-schema --path <schema-file>` | `fragment print-schema` and `fragment simulate-scenario`, each with `--path <schema-file>` |
| MCP         | `verify_schema`                               | `export_schema`, `get_scenario`, and `get_balances_at_step`                                |

A scenario is an entry in `scenes`. Each event names an entry type and supplies its parameters.
`get_balances_at_step` takes `schemaKey`, `scenarioId`, an optional 1-based `stepIndex` and an optional `accountPath` prefix.
The [scenario-testing section](https://fragment.dev/skills/mcp-guides/design-methodology.md#testing-with-scenarios) shows a full scenario and how to read its results.
For application integration, follow the [coding-agent quickstart](https://fragment.dev/skills/quickstart.md).

For a payment scenario, `verify_schema.valid` and `errors` describe the Schema and its Flow. Inspect `scenarioErrors` for individual steps, even when the schema has no Flow. A deliberately rejected refund can coexist with a valid Schema. Use `get_balances_at_step` to check that the rejection preserved balances. [Payment Scenarios](https://fragment.dev/skills/mcp-guides/payment-scenarios.md)

## Add a Payment type

A Payment type defines payment-provider activity and its accounting entries. It goes into `payments.types`.
The [Make Payments guide](https://fragment.dev/docs/make-payments) holds a complete card pay-in definition. Copy it and change the account paths.

Follow these rules when you edit the JSON:

1. An originated card pay-in needs the `settled`, `chargeback_settled`, `chargeback_countered` and `chargeback_reversed` entries. The `initiated`, `failed`, `refund_initiated` and `refund_failed` entries are optional.
2. Add `initiated` and `failed` together, and `refund_initiated` and `refund_failed` together. `verify_schema` rejects one without the other.
3. Mark system lines with `"system"`, such as `payment_settlement_line` and `payment_fee_line`. Their amounts use fixed parameters, such as `{{settled_amount}}` and `{{fragment_fee_amount}}`.
4. Only the `initiated` entry takes `conditions`. A condition reads `totalBalance` on an account whose `totalBalanceUpdates` is `strong`.
5. Payment lines cannot have `tx`, `tags` or `repeated`.
6. Set `"payment": { "enabled": true }` on the account that holds payment funds.

Payment types support `typeVersion` 1 only. A deployed Payment type must match its deployed definition exactly, including each line `key`, the line order and every `description`.
Removing an optional entry and adding it again gives its lines new keys. Deployment then reports `accounting entry '<event>' changed`.

This excerpt shows the `settled` entry of a pay-in:

```json snippet
{
  "settled": {
    "description": "Order {{order_id}} settled",
    "lines": [
      {
        "key": "settlement",
        "system": "payment_settlement_line",
        "account": { "path": "assets/payments" },
        "amount": "{{settled_amount}}"
      },
      {
        "key": "fee",
        "system": "payment_fee_line",
        "account": { "path": "assets/payments" },
        "amount": "-{{fragment_fee_amount}}"
      },
      {
        "key": "receivable",
        "account": { "path": "assets/receivable:{{order_id}}" },
        "amount": "-{{settled_amount}}"
      },
      {
        "key": "fee-expense",
        "account": { "path": "expense/payment-fees" },
        "amount": "{{fragment_fee_amount}}"
      }
    ]
  }
}
```

## Fragment CLI

The Fragment CLI works from your terminal or coding agent without an MCP connection.
Install it with npm:

```bash
npm install -g @fragment-dev/cli
```

An agent with a shell can keep the Schema in a local file and skip the export and save calls.
Name the file `fragment.jsonc`, then run:

```bash
fragment verify-schema --path fragment.jsonc
fragment save-schema-draft --path fragment.jsonc --watch
```

`save-schema-draft` saves a draft and replaces the designer content, like the MCP tool.
With `--watch`, it saves 1 second after each change to the file, at most 1 draft per 60 seconds.
`--path` defaults to `fragment.jsonc`, and `-` reads stdin. `--json` prints the result as JSON.
`verify-schema` checks the file locally.

Use the CLI to:

- Validate and pretty-print Schemas.
- Simulate scenarios and inspect account balances.
- Publish Schemas and create ledgers.
- Post and query ledger entries.
- Generate GraphQL queries for SDK integration.

[Use the CLI](https://fragment.dev/docs/call-the-api#use-the-cli) covers installation and authentication. Run `fragment help` for every command and `fragment <command> --help` for its options.

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Ledger Fundamentals

A Fragment schema defines accounts and entry types for your product's financial events.
The ledger records those events and tracks balances. Recording an entry does not move money through a payment provider.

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
Accounts form a tree, and child accounts inherit their parent's type.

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
Define a template with a plain key; put parameters after the colon in entry paths.

| Location           | Example                                               |
| ------------------ | ----------------------------------------------------- |
| Account definition | `sellers`, with `template: true`, under `liabilities` |
| Entry line         | `liabilities/sellers:{{seller_id}}`                   |
| Runtime instance   | `liabilities/sellers:seller_a`                        |

Parameters must not appear in account keys. Their names match the parameters supplied when posting an entry.
Nested templates each take their own instance suffix:

```text
assets/receivables/customer:{{customer_id}}/invoice:{{invoice_id}}
```

Use nesting when the product needs balances at each level.

The designer tools reference an account by `accountId`. On a template account, or an account under one, the stored path carries an instance value per template account:

| Line or condition input                                             | Stored path                          |
| ------------------------------------------------------------------- | ------------------------------------ |
| `accountId` of `sellers`                                            | `liabilities/sellers:{{sellers_id}}` |
| `accountId` plus `accountPath: "liabilities/sellers:{{seller_id}}"` | `liabilities/sellers:{{seller_id}}`  |

The default variable is the account key plus `_id`. It becomes a required parameter of the entry or Payment, so pass `accountPath` when the name matters.
`accountPath` must be the account's own path, with a value after the colon of every template account and nowhere else.
Renaming an account keeps the variable you chose.

The [design methodology](https://fragment.dev/skills/mcp-guides/design-methodology.md) covers account structure and modeling decisions.

## Entry types and amounts

An entry type defines the lines posted together for one financial event.
Each line specifies an account and an amount. These schematic lines record a customer deposit:

```text
customer_deposit
  assets/banks/operating                 {{amount}}
  liabilities/customers:{{customer_id}}  {{amount}}
```

Amounts are integer minor units expressed as strings.
Currency precision determines their display value; for USD, `"10000"` means $100.00.

| Expression             | Meaning                         |
| ---------------------- | ------------------------------- |
| `{{amount}}`           | Parameter supplied when posting |
| `-{{amount}}`          | Decrease the account balance    |
| `{{amount}} - {{fee}}` | Subtract a parameterized fee    |

Entry types also support descriptions, tags, and balance conditions.
`update_entry_type` clears a description on the entry type or on a line with `description: null`; an empty string is refused.
Use tags for business references shared across entries, such as an order or transfer ID.

```json
{ "key": "order_id", "value": "{{order_id}}" }
```

Conditions reject entries when required balances do not hold.
See [consistency and conditions](https://fragment.dev/skills/mcp-guides/consistency.md) for preconditions, postconditions, and balance consistency.
MCP designer tools do not accept groups; use tags when modeling through those tools.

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

Fees require an income line. Here the customer loses the full amount, and the bank sends the amount less the fee:

```text
Withdrawal with fee:
  assets/banks/operating                 -{{amount}} + {{fee}}
  liabilities/customers:{{customer_id}}  -{{amount}}
  income/fees                            {{fee}}

Check: (-amount + fee) - (-amount) = fee - 0
```

Common balancing errors include:

- Giving opposite signs to the asset and liability lines of a deposit.
- Omitting the income line when recording a fee.
- Trying to balance one currency against another.

## Validate and demonstrate the model

Validate accounting rules, then simulate concrete events to check expected balances.
Keep the schema and its scenario together during review.

| Environment  | Validate                                      | Inspect and simulate                                                                       |
| ------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| CLI          | `fragment verify-schema --path <schema-file>` | `fragment print-schema` and `fragment simulate-scenario`, each with `--path <schema-file>` |
| MCP designer | `verify_schema`                               | `get_schema`, `add_scenario`, `add_event_to_scenario`, and `get_scenario`                  |

Use the [scenario-testing section](https://fragment.dev/skills/mcp-guides/design-methodology.md#testing-with-scenarios) to verify the model.
For application integration, follow the [coding-agent quickstart](https://fragment.dev/skills/quickstart.md).

## Payment types through MCP

Payment types define payment-provider activity and its accounting entries. Use `add_payment_type` to create an active card pay-in.
Creation includes settlement and chargeback accounting. It creates the default payment account and missing parents when none exists.

1. Read `get_schema` for payment-type IDs, then `get_payment_type` for line IDs, condition IDs, tags, parameters, and errors.
2. Use `update_payment_type` to edit its amount, name, existing payment tags, or one accounting entry's user lines and conditions.
3. Use `add_payment_fields` / `remove_payment_fields` for user lines, conditions, and payment tags. Supply `event` when editing lines or conditions. Only the initiated entry takes conditions. A condition cannot repeat. A condition reads `totalBalance`, on an account whose `totalBalanceUpdates` consistency is `strong`. Pass `currencyCode` when the account is multi-currency. A payment type with conditions charges saved payment methods only; Checkout is refused.
4. Use `add_payment_entry` / `remove_payment_entry` for optional initiated, failed or refund accounting. Required entries and system lines are protected. Add `refund_initiated` and `refund_failed` together; `verify_schema` rejects one without the other.
5. Run `verify_schema` before deployment.

Payment types currently support version 1 only. MCP payment tools edit the draft, including types whose names match deployed definitions.
`delete_payment_type` removes a type and its scenario events from the draft. Duplicate names are rejected at deployment.
When the schema has ledgers, deployment also rejects incompatible changes to deployed definitions; previously absent refund entries may be added.
A deployed payment type must match its deployed definition exactly, including each line's `key`, line order and every `description`.
Removing an optional entry and adding it again gives its lines new keys, so deployment reports `accounting entry '<event>' changed`.
`restore_payment_type` replaces a payment type in the draft with its deployed definition, found by its deployed name, and `restore_entry_type` does the same for a ledger entry type. Both give the restored lines, conditions and tags new IDs, so read the type again before editing it.
In `update_payment_type`, `description: null` clears the description of an entry or a user line.
`set_account_payment` changes the payment-account designation using the designer's eligibility rules and repoints system lines.
Configure that account with the account tools first. Payment lines cannot use linked accounts, transaction matches, repeats, or line tags.

## Fragment CLI

The Fragment CLI works from your terminal or coding agent without an MCP connection.
Install it with npm:

```bash
npm install -g @fragment-dev/cli
```

Use the CLI to:

- Validate and pretty-print schemas.
- Simulate scenarios and inspect account balances.
- Publish schemas and create ledgers.
- Post and query ledger entries.
- Generate GraphQL queries for SDK integration.

[Use the CLI](https://fragment.dev/docs/call-the-api#use-the-cli) covers installation and authentication. Run `fragment help` for every command and `fragment <command> --help` for its options.

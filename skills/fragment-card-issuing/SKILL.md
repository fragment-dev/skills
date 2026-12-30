---
name: fragment-card-issuing
description: "Auth holds, captures, settlements, and returns for debit and credit card programs, as Schema JSON."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Card Issuing Pattern

Card programs (debit or credit) follow an authorization lifecycle. Each card transaction goes through multiple states, tracked with sub-accounts.

## Account Structure

Debit card:

```text
assets/banks/operating-account
liabilities/user (template)
  available is the spendable balance (strong consistency for postconditions)
  blocked is held by authorization, not yet captured
liabilities/card-payables/captured is owed to the card network
```

Credit card:

```text
assets/banks/operating-account
assets/users (template)
  spent is current billing cycle spending
  due is the amount owed after statement close
liabilities/card-payables
  authorized
  captured
```

The debit card accounts as Schema JSON. The `available` account has strong consistency:

```json account
{
  "key": "assets",
  "type": "asset",
  "children": [{ "key": "banks", "children": [{ "key": "operating-account" }] }]
}
```

```json account
{
  "key": "liabilities",
  "type": "liability",
  "children": [
    {
      "key": "user",
      "template": true,
      "children": [
        {
          "key": "available",
          "consistencyConfig": { "totalBalanceUpdates": "strong" }
        },
        { "key": "blocked" }
      ]
    },
    {
      "key": "card-payables",
      "children": [{ "key": "captured" }]
    }
  ]
}
```

## Entry Types

### Auth Hold (debit)

Block funds in the user's available balance.
The postcondition on `available` prevents overdraft:

```json entry
{
  "type": "auth_hold",
  "typeVersion": 1,
  "conditions": [
    {
      "account": { "path": "liabilities/user:{{user_id}}/available" },
      "currency": { "code": "USD" },
      "postcondition": { "totalBalance": { "gte": "-{{overdraft_limit}}" } }
    }
  ],
  "lines": [
    {
      "key": "available",
      "account": { "path": "liabilities/user:{{user_id}}/available" },
      "amount": "-{{auth_amount}}"
    },
    {
      "key": "blocked",
      "account": { "path": "liabilities/user:{{user_id}}/blocked" },
      "amount": "{{auth_amount}}"
    }
  ]
}
```

### Auth Release

Return blocked funds to available, such as when a hold expires:

```json entry
{
  "type": "auth_release",
  "typeVersion": 1,
  "lines": [
    {
      "key": "blocked",
      "account": { "path": "liabilities/user:{{user_id}}/blocked" },
      "amount": "-{{auth_amount}}"
    },
    {
      "key": "available",
      "account": { "path": "liabilities/user:{{user_id}}/available" },
      "amount": "{{auth_amount}}"
    }
  ]
}
```

### Auth Capture (debit)

Move funds from blocked to card-payables when the merchant charges the card.
The `auth_adjustment_amount` handles partial captures. It returns the unused portion to available:

```json entry
{
  "type": "auth_capture",
  "typeVersion": 1,
  "lines": [
    {
      "key": "blocked",
      "account": { "path": "liabilities/user:{{user_id}}/blocked" },
      "amount": "-{{capture_amount}} - {{auth_adjustment_amount}}"
    },
    {
      "key": "captured",
      "account": { "path": "liabilities/card-payables/captured" },
      "amount": "{{capture_amount}}"
    },
    {
      "key": "available",
      "account": { "path": "liabilities/user:{{user_id}}/available" },
      "amount": "{{auth_adjustment_amount}}"
    }
  ]
}
```

### Settlement

Pay the card network:

```json entry
{
  "type": "settle_capture",
  "typeVersion": 1,
  "lines": [
    {
      "key": "captured",
      "account": { "path": "liabilities/card-payables/captured" },
      "amount": "-{{settlement_amount}}"
    },
    {
      "key": "bank",
      "account": { "path": "assets/banks/operating-account" },
      "amount": "-{{settlement_amount}}"
    }
  ]
}
```

### Returns

A return on a credit card reduces the user's spent balance:

```json entry
{
  "type": "initiate_return",
  "typeVersion": 1,
  "lines": [
    {
      "key": "captured",
      "account": { "path": "liabilities/card-payables/captured" },
      "amount": "-{{return_amount}}"
    },
    {
      "key": "spent",
      "account": { "path": "assets/users:{{user_id}}/spent" },
      "amount": "-{{return_amount}}"
    }
  ]
}
```

The card network then returns the funds in a settlement:

```json entry
{
  "type": "settle_return",
  "typeVersion": 1,
  "lines": [
    {
      "key": "captured",
      "account": { "path": "liabilities/card-payables/captured" },
      "amount": "{{settlement_amount}}"
    },
    {
      "key": "bank",
      "account": { "path": "assets/banks/operating-account" },
      "amount": "{{settlement_amount}}"
    }
  ]
}
```

The return entry posts to `assets/users:{{user_id}}/spent`, so the credit card accounts must exist:

```json account
{
  "key": "assets",
  "type": "asset",
  "children": [
    {
      "key": "users",
      "template": true,
      "children": [{ "key": "spent" }, { "key": "due" }]
    }
  ]
}
```

## Key Design Decisions

1. `available` vs `blocked`: Split the user liability to distinguish spendable funds from held funds.
2. `authorized` vs `captured`: For credit cards, track the full lifecycle. For debit cards, a simpler blocked/captured split often suffices.
3. Postconditions: Required on the available account to prevent overspending. Needs strong consistency. See the consistency guide for all condition types (postcondition `gte`/`eq`, precondition `gte`/`eq`).
4. Aggregate settlement: Card networks settle in batches. The settle entry type aggregates multiple captures.

## Build the Schema through MCP

1. Call `export_schema` with `source: "draft"`.
2. Add the account tree to `chartOfAccounts.accounts`. Set `"template": true` on the user account.
3. Set `totalBalanceUpdates` to `strong` in the `consistencyConfig` of the `available` account.
4. Add each entry type to `ledgerEntries.types` with its `lines` and `conditions`.
5. Send the whole document to `save_schema_draft`, then call `verify_schema`.
6. Add a scenario to `scenes`, as in the [design methodology](https://fragment.dev/skills/mcp-guides/design-methodology.md#testing-with-scenarios), and read its balances with `get_balances_at_step`.

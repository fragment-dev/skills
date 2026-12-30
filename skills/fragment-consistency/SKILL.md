---
name: fragment-consistency
description: "How to configure strong vs eventual consistency for balances, lines, and entry conditions in Schema JSON."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Consistency Configuration

Fragment lets you make granular tradeoffs between throughput and consistency per account.
Set consistency in the `consistencyConfig` object of an account in `chartOfAccounts.accounts`.
Set conditions in the `conditions` array of an entry type in `ledgerEntries.types`.

## Balance Consistency

Two fields control an account. `totalBalanceUpdates` controls its balance, and `lines` controls its lines.

```json account
{
  "key": "assets",
  "type": "asset",
  "children": [
    {
      "key": "bank",
      "consistencyConfig": {
        "totalBalanceUpdates": "strong",
        "lines": "strong"
      }
    }
  ]
}
```

- `strong`: Balance updates immediately after every entry. Required for entry conditions (overdraft checks).
- `eventual`: Higher throughput, but the balance may be stale. Good for reporting accounts.

The default is `eventual` for both fields.
When an account sets `totalBalanceUpdates`, also set it in `chartOfAccounts.defaultConsistencyConfig`. Otherwise the CLI reports `Account has totalBalanceUpdates set, but schema uses ownBalance`.

## When to use strong consistency

Use strong `totalBalanceUpdates` on accounts that:

1. Need entry conditions (such as "balance must stay >= 0").
2. Are displayed to users as their "current balance".
3. Are used for authorization decisions.

Use eventual consistency on accounts that:

1. Are used for aggregation or reporting.
2. Do not need real-time accuracy.
3. Need high write throughput.

## Entry Conditions (pre/postconditions)

Entry conditions prevent invalid entries from being posted. They require the account to have `totalBalanceUpdates: "strong"`.
A condition names an `account` path and holds a `postcondition` or a `precondition`.
Each holds a `totalBalance` object with one operator: `gte`, `lte` or `eq`. Set `currency` when the account is multi-currency.

Postcondition to prevent overdrafts. If the balance would go below 0 after posting, the entry is rejected:

```json entry
{
  "type": "user_spend",
  "typeVersion": 1,
  "conditions": [
    {
      "account": { "path": "liabilities/users:{{user_id}}/available" },
      "currency": { "code": "USD" },
      "postcondition": { "totalBalance": { "gte": "0" } }
    }
  ],
  "lines": [
    {
      "key": "user",
      "account": { "path": "liabilities/users:{{user_id}}/available" },
      "amount": "-{{amount}}"
    },
    {
      "key": "bank",
      "account": { "path": "assets/bank" },
      "amount": "-{{amount}}"
    }
  ]
}
```

Precondition to check for sufficient balance before spending.
If the customer's AP funds balance is less than the payment amount, the entry is rejected.
This suits bill payment flows that check "do you have enough?" before initiating the payment:

```json entry
{
  "type": "bill_initiated",
  "typeVersion": 1,
  "conditions": [
    {
      "account": {
        "path": "liabilities/payables/customers/customer:{{customer_id}}/ap-funds"
      },
      "currency": { "code": "USD" },
      "precondition": { "totalBalance": { "gte": "{{amount}}" } }
    }
  ],
  "lines": [
    {
      "key": "funds",
      "account": {
        "path": "liabilities/payables/customers/customer:{{customer_id}}/ap-funds"
      },
      "amount": "-{{amount}}"
    },
    {
      "key": "bank",
      "account": { "path": "assets/bank" },
      "amount": "-{{amount}}"
    }
  ]
}
```

Precondition for optimistic concurrency. If the balance has changed since you read it, the entry is rejected:

```json entry
{
  "type": "bank_adjustment",
  "typeVersion": 1,
  "conditions": [
    {
      "account": { "path": "assets/bank" },
      "currency": { "code": "USD" },
      "precondition": { "totalBalance": { "eq": "{{expected_balance}}" } }
    }
  ],
  "lines": [
    {
      "key": "bank",
      "account": { "path": "assets/bank" },
      "amount": "{{amount}}"
    },
    {
      "key": "suspense",
      "account": { "path": "liabilities/suspense" },
      "amount": "{{amount}}"
    }
  ]
}
```

Postcondition to enforce a complete drain (budget reservation).
It ensures the reserved bucket is empty after payout, so no partial payouts are allowed.
This suits reservations where funds are earmarked for one purpose and must be fully consumed or returned:

```json entry
{
  "type": "reservation_paid_out",
  "typeVersion": 1,
  "conditions": [
    {
      "account": {
        "path": "liabilities/org:{{org_id}}/task:{{task_id}}/reserved"
      },
      "currency": { "code": "USD" },
      "postcondition": { "totalBalance": { "eq": "0" } }
    }
  ],
  "lines": [
    {
      "key": "reserved",
      "account": {
        "path": "liabilities/org:{{org_id}}/task:{{task_id}}/reserved"
      },
      "amount": "-{{amount}}"
    },
    {
      "key": "bank",
      "account": { "path": "assets/bank" },
      "amount": "-{{amount}}"
    }
  ]
}
```

The entries above post to these accounts. Each account that a condition reads has strong `totalBalanceUpdates`:

```json account
{
  "key": "liabilities",
  "type": "liability",
  "consistencyConfig": { "totalBalanceUpdates": "strong" },
  "children": [
    {
      "key": "users",
      "template": true,
      "children": [{ "key": "available" }]
    },
    { "key": "suspense" },
    {
      "key": "payables",
      "children": [
        {
          "key": "customers",
          "children": [
            {
              "key": "customer",
              "template": true,
              "children": [{ "key": "ap-funds" }]
            }
          ]
        }
      ]
    },
    {
      "key": "org",
      "template": true,
      "children": [
        { "key": "task", "template": true, "children": [{ "key": "reserved" }] }
      ]
    }
  ]
}
```

### Postcondition vs Precondition: when to use which

- Postcondition `gte` 0: The balance must not go negative after this entry. Best for overdraft prevention on wallet or available accounts.
- Postcondition `eq` 0: The bucket must be completely drained. Best for budget reservation, so reserved funds are fully consumed or returned.
- Postcondition `gte` `{{min_balance}}`: The balance must stay above a parameterized minimum. Useful for reserve requirements.
- Precondition `gte` `{{amount}}`: The balance must be at least this amount before this entry. Best for payment authorization.
- Precondition `eq` `{{expected}}`: Optimistic concurrency control. Guarantees no concurrent modification.

Both kinds accept the operators `gte`, `lte` and `eq`.

## Parameterized conditions

Conditions can use `{{parameters}}` in the account path and amount:

- `"gte": "0"` sets a fixed floor.
- `"gte": "-{{overdraft_limit}}"` sets a per-user overdraft limit.

## Default consistency

Set defaults for all accounts in `chartOfAccounts`. Individual accounts can override the default:

```json snippet
{
  "chartOfAccounts": {
    "defaultConsistencyConfig": {
      "totalBalanceUpdates": "strong",
      "lines": "strong"
    }
  }
}
```

## Legacy: ownBalanceUpdates (deprecated)

Older Schemas may use `ownBalanceUpdates` and `ownBalance` conditions instead of `totalBalanceUpdates` and `totalBalance`. These are deprecated:

- `ownBalanceUpdates` only controls the account's own balance (excluding children). `totalBalanceUpdates` controls the total balance (self + children), which is the correct behavior for most use cases.
- `ownBalance` conditions only check the account's own balance. `totalBalance` conditions check the total including children.
- A Schema cannot mix both. Use `totalBalanceUpdates` and `totalBalance` for all new Schemas.

When you edit an existing Schema that uses `ownBalanceUpdates`, keep its fields as they are. For new Schemas, always use `totalBalance` conditions.

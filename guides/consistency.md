<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Consistency Configuration

Fragment lets you make granular tradeoffs between throughput and consistency per account.

## Balance Consistency

Use set_account_consistency to control whether an account's balance is strongly or eventually consistent:

set_account_consistency(accountId, field: "balanceUpdates", value: "strong")
set_account_consistency(accountId, field: "lines", value: "strong")

- strong: Balance updates immediately after every entry. Required for entry conditions (overdraft checks).
- eventual: Higher throughput but balance may be stale. Good for reporting accounts.

Default is eventual for both fields.

## When to use strong consistency

Use strong totalBalanceUpdates on accounts that:

1. Need entry conditions (e.g. "balance must stay >= 0")
2. Are displayed to users as their "current balance"
3. Are used for authorization decisions

Use eventual consistency on accounts that:

1. Are used for aggregation/reporting
2. Don't need real-time accuracy
3. Need high write throughput

## Entry Conditions (pre/postconditions)

Entry conditions prevent invalid entries from being posted. They require the account to have totalBalanceUpdates: strong. Use add_entry_condition to add them, or include them in add_entry_type when creating the entry type.

Postcondition — prevent overdrafts:
add_entry_condition({
entryTypeId: "...",
accountPath: "liabilities/users:{{user_id}}/available",
conditionType: "post",
field: "totalBalance",
operator: "gte",
amount: "0",
currencyCode: "USD"
})

If the balance would go below 0 after posting, the entry is rejected.

Precondition — check sufficient balance before spending:
add_entry_condition({
entryTypeId: "...",
accountPath: "liabilities/payables/customers/customer:{{customer_id}}/ap-funds",
conditionType: "pre",
field: "totalBalance",
operator: "gte",
amount: "{{amount}}",
currencyCode: "USD"
})

If the customer's AP funds balance is less than the payment amount, the entry is rejected. This is useful for bill payment flows where you want to check "do you have enough?" before initiating the payment.

Precondition — optimistic concurrency:
add_entry_condition({
entryTypeId: "...",
accountPath: "assets/bank",
conditionType: "pre",
field: "totalBalance",
operator: "eq",
amount: "{{expected_balance}}",
currencyCode: "USD"
})

If the balance has changed since you read it, the entry is rejected. Use delete_entry_condition to remove a condition.

Postcondition — enforce complete drain (budget reservation):
add_entry_condition({
entryTypeId: "...",
accountPath: "liabilities/.../task:{{task_id}}/reserved_disbursement",
conditionType: "post",
field: "totalBalance",
operator: "eq",
amount: "0",
currencyCode: "USD"
})

This ensures the reserved bucket is completely empty after payout — no partial payouts allowed. Useful for budget reservation patterns where funds are earmarked for a specific purpose and must be fully consumed or returned.

### Postcondition vs Precondition: when to use which

- Postcondition gte 0: "The balance must not go negative after this entry." Best for overdraft prevention on wallet/available accounts.
- Postcondition eq 0: "The bucket must be completely drained." Best for budget reservation — ensuring reserved funds are fully consumed or returned.
- Postcondition gte {{min_balance}}: "The balance must stay above a parameterized minimum." Useful for maintaining reserve requirements.
- Precondition gte {{amount}}: "The balance must be at least this amount before this entry." Best for payment authorization.
- Precondition eq {{expected}}: Optimistic concurrency control. Guarantees no concurrent modification.

Postcondition operators: gte, lte, eq
Precondition operators: gte, lte, eq

## Parameterized conditions

Conditions can use {{parameters}} in the account path and amount:

- gte: "0" — fixed floor
- gte: "-{{overdraft_limit}}" — per-user overdraft limit

## Default consistency

Set defaults for all accounts in the schema:
"chartOfAccounts": {
"defaultConsistencyConfig": {
"totalBalanceUpdates": "strong",
"lines": "strong"
}
}

Individual accounts can override the default.

## Legacy: ownBalanceUpdates (deprecated)

Older schemas may use `ownBalanceUpdates` and `ownBalance` conditions instead of `totalBalanceUpdates` and `totalBalance`. These are deprecated:

- `ownBalanceUpdates` only controls the account's own balance (excluding children). `totalBalanceUpdates` controls the total balance (self + children), which is the correct behavior for most use cases.
- `ownBalance` conditions only check the account's own balance. `totalBalance` conditions check the total including children.
- A schema cannot mix both — use `totalBalanceUpdates` and `totalBalance` for all new schemas.

When working with existing schemas that use `ownBalanceUpdates`, the tools use `totalBalanceUpdates` via set_account_consistency. For new schemas, always use `totalBalance` conditions.

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Card Issuing Pattern

Card programs (debit or credit) follow an authorization lifecycle. Each card transaction goes through multiple states, tracked with sub-accounts.

## Account Structure

Debit card:
assets/banks/operating-account
liabilities/user (template)
available — spendable balance (strong consistency for postconditions)
blocked — held by authorization, not yet captured
liabilities/card-payables/captured — owed to card network

Credit card:
assets/banks/operating-account
assets/users (template)
spent — current billing cycle spending
due — amount owed after statement close
liabilities/card-payables
authorized
captured

## Entry Types

### Auth Hold (debit)

Block funds in the user's available balance:
auth_hold:
liabilities/user:{{user_id}}/available -{{auth_amount}}
liabilities/user:{{user_id}}/blocked {{auth_amount}}

Postcondition on available (prevents overdraft):
account: liabilities/user:{{user_id}}/available
postcondition: totalBalance gte "-{{overdraft_limit}}"
currency: USD

### Auth Release

Return blocked funds to available (e.g. hold expires):
auth_release:
liabilities/user:{{user_id}}/blocked -{{auth_amount}}
liabilities/user:{{user_id}}/available {{auth_amount}}

### Auth Capture (debit)

Move from blocked to card-payables (merchant charges the card):
auth_capture:
liabilities/user:{{user_id}}/blocked -{{capture_amount}} - {{auth_adjustment_amount}}
liabilities/card-payables/captured {{capture_amount}}
liabilities/user:{{user_id}}/available {{auth_adjustment_amount}}

The auth_adjustment_amount handles partial captures — returning the unused portion to available.

### Settlement

Pay the card network:
settle_capture:
liabilities/card-payables/captured -{{settlement_amount}}
assets/banks/operating-account -{{settlement_amount}}

### Returns

initiate_return:
liabilities/card-payables/captured -{{return_amount}}
assets/users:{{user_id}}/spent -{{return_amount}}

settle_return:
liabilities/card-payables/captured {{settlement_amount}}
assets/banks/operating-account {{settlement_amount}}

## Key Design Decisions

1. available vs blocked: Split the user liability to distinguish spendable funds from held funds.
2. authorized vs captured: For credit cards, track the full lifecycle. For debit cards, a simpler blocked/captured split often suffices.
3. Postconditions: Required on the available account to prevent overspending. Needs strong consistency. See the consistency guide for all condition types (postcondition gte/eq, precondition gte/eq).
4. Aggregate settlement: Card networks settle in batches. The settle entry type aggregates multiple captures.

## Building with Tools

1. Create the account tree with add_account (set template: true on user accounts)
2. Set the available account to strong consistency: set_account_consistency(availableId, "balanceUpdates", "strong")
3. Create entry types atomically with add_entry_type including lines and conditions:
   add_entry_type({ type: "auth_hold", lines: [...], conditions: [{
   accountPath: "liabilities/user:{{user_id}}/available",
   conditionType: "post", field: "totalBalance", operator: "gte",
   amount: "-{{overdraft_limit}}", currencyCode: "USD"
   }]})
4. Verify with verify_schema, then test with scenarios

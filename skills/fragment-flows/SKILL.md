---
name: fragment-flows
description: "Confirm who pays whom and which accounts hold cash. Show how each scenario connects real payments to ledger entries."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Funds Flows

A flow connects real-world payments to entries in the user’s ledger. Use it to answer two questions.

- Who paid whom, how much and when?
- Which ledger accounts changed, and why?

The center box represents the business and its ledger. Each outer box represents an external party.

```text
Customer  ─────  Marketplace  ─────  Seller
 sender            ledger          receiver
```

`relationship` controls placement only. A `sender` appears on the left. A `receiver` appears on the right.
A customer stays on the left when the business refunds them. The money moves in the opposite direction.

On the Schema, the Flow tab connects every declared entity to the business. In a scenario, it shows only the parties that exchange cash with the business.

| Scenario view       | What the user sees                                                                                                                                                                                             |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Zoom 2, the default | The ledger accounts used in the scenario, their balances and the external parties’ names. Each step highlights the accounts it affects. Entity balances stay hidden.                                           |
| Zoom 1              | One box per party and one for the business. Balances start at zero and track changes during the scenario. The full step list stays visible. The arrows and autoplay skip steps without external cash movement. |

## How the map decides what moves

`entity` identifies the external counterparty to a cash movement.

For each scenario step, the map reads the entry the simulator posts. It calculates the net change across all accounts in `flow.cashAccounts`, separately for each currency.
The sign determines the direction. The size of the change determines the amount.

| Change in listed cash accounts | What the map draws                                                 |
| ------------------------------ | ------------------------------------------------------------------ |
| Cash increases by $100         | $100 moves from the entity to the business.                        |
| Cash decreases by $90          | $90 moves from the business to the entity.                         |
| Cash stays the same            | No transfer. Zoom 2 still highlights the affected ledger accounts. |

For example, allocating $90 to a seller creates a payable. The seller receives nothing yet.
Paying that payable reduces cash by $90. Only the payout draws a transfer to the seller.

Fragment payment fees have one special rule. They reduce the business’s cash balance but leave the customer’s transfer at the full payment amount.

## Confirm the entities with the user

Read the user’s description, the entry types and the scenarios. Identify who actually pays the business and who receives money from it.

If the parties are unclear, ask the user directly.

> Which entities pay your business or get paid by it?

Default to one entity per role. Use the user’s own terms, such as Customer or Clinics.
Payments from different people or organizations can share one entity key. The box shows their combined balance.

Use separate entities when the user wants to distinguish specific parties or their individual balances matter.

**Never mix a shared entity and individual entities for the same role in one flow.**
Apply that choice consistently across all scenarios in the Schema.

If two clinics pay $100 and $200, one Clinics box shows −$300.
Separate boxes show −$100 for Clinic 1 and −$200 for Clinic 2.

Before you draw the flow, **list who pays the business and whom the business pays**. Wait for the user’s approval.

> Clinics pay your business, and your business pays pharmacies. I’ll group all clinics in one box and all pharmacies in another. Is that correct?

Give each entity a unique key and a nonblank display name. Use at most five entities on each side.
A party that both pays and receives money needs only one box. Choose its side by its usual role.

## Confirm which accounts represent cash

Every account in `flow.cashAccounts` must have type `asset`, either directly or inherited from a parent.
Use the exact path from the chart of accounts. For a bank account under `asset/`, use `asset/bank`.
The examples below use `assets/bank` because the root key is `assets`.

Read the posting paths in the entry types and payment accounting. Find where the business receives, holds and pays out money.
Use those paths to propose `flow.cashAccounts`. Explain when the user will see cash enter and leave the business.

If the user doesn’t use Fragment Payments, **ask which accounts represent cash**. Confirm your proposed list when you have one.

> Do `assets/stripe-balance` and `assets/bank` both represent cash for your business?

If you can’t tell, ask “Which of your accounts represent cash?” Wait for the answer before choosing paths.
You can confirm the cash accounts and entities in the same message.

With Fragment Payments, use the cash account that receives funds at settlement. Check the payment type’s `settled` entry for the exact path.

- **Leave pending funds out of `flow.cashAccounts`** so the user sees money move from the entity to the business at settlement. Initiation still appears in the ledger.
- List each exact posting path once. Listing a parent does not match postings to its children. List both only when entries post directly to both.
- For a template account, include the instance or parameter, such as `assets/bank:{{bank_id}}`. Check that the scenario supplies the parameter.
- Moving $75 from one listed account to another leaves total cash unchanged. Omit `entity` on that entry.

For example, a delivery service collects a Fragment payment and allocates the proceeds.
The payment settles into `assets/cash/payments`. Leave out `assets/pending-payments` and the parent account `assets/cash`.
This scenario posts no entries directly to the parent.

Add `flow` at the top level of the Schema, alongside `scenes`.

```json
{
  "flow": {
    "cashAccounts": [{ "path": "assets/cash/payments" }],
    "entities": [
      { "key": "customer", "name": "Customer", "relationship": "sender" }
    ]
  }
}
```

## Assign counterparties to scenario steps

Use the approved entity keys. A step can have at most one external counterparty.

| Scenario data                                 | Where to put `entity`                                                                                                     |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Ordinary entry with external cash movement    | On the event, beside `entry`. This includes an opening deposit from an external party.                                    |
| Ordinary entry without external cash movement | Omit it. This includes allocations and transfers between listed cash accounts.                                            |
| Simulated Fragment payment                    | Set it once beside `ik` in the scenario’s `payments` array if any lifecycle event moves external cash. Otherwise omit it. |
| Payment event                                 | Never set it here. The event inherits the counterparty through `payment.ik`.                                              |

This example belongs inside one item in `scenes`. Amounts use integer minor units, so `"10000"` means $100 in USD.
The customer pays the delivery service. Stop at allocation. It records what the business owes without paying anyone.

```json
{
  "payments": [
    {
      "ik": "order-1",
      "type": "order_payment",
      "typeVersion": 1,
      "entity": "customer",
      "parameters": { "amount": "10000" }
    }
  ],
  "events": [
    {
      "eventType": "payment",
      "description": "The customer starts a $100 payment.",
      "payment": { "ik": "order-1", "event": "initiated" }
    },
    {
      "eventType": "payment",
      "description": "The $100 payment settles. Fragment deducts a $3.20 fee.",
      "payment": { "ik": "order-1", "event": "settled" }
    },
    {
      "eventType": "entry",
      "description": "The delivery service reserves $70 for the merchant, $15 for the driver and $5 for taxes.",
      "entry": {
        "type": "allocate_order",
        "parameters": {
          "amount": "10000",
          "merchant": "7000",
          "driver": "1500",
          "tax": "500"
        }
      }
    }
  ]
}
```

## Write scenario event descriptions

When the Schema has a flow, give every event a nonblank `description`, including internal allocations.

Describe what happens in plain language. Name the party and choose a verb that matches the payment stage.
Include the amount when it helps. Use a second short sentence for a fee or allocation recorded in the same entry.

Include an invoice or order number only when it helps distinguish payments. Write “for invoice 102.”
Avoid bare IDs, label prefixes and dot separators.

| Stage      | Description                                                                       |
| ---------- | --------------------------------------------------------------------------------- |
| Initiation | The customer starts an $8,000 payment for invoice 102.                            |
| Settlement | The customer’s $8,000 payment settles into escrow. The platform earns a $160 fee. |
| Allocation | The platform reserves $7,840 for the pharmacy.                                    |
| Payout     | The pharmacy receives $7,840 by wire.                                             |

## Build a payment flow

Use a payment declaration for each collection or payout. Put the payer or recipient’s entity on that declaration. A refund and a dispute inherit the original payment’s counterparty. Give an allocation its own ledger event. Its lines can change several liabilities while the payment account stays still.

### Shared runnable base

The three scenarios require a payments-enabled workspace. For a new project in that workspace, call `create_project` with the agreed `schemaKey` and `"example": "delivery-service"`. This initializes version 1 with the Delivery Service Payment Types.

To reuse an existing Delivery Service project, call `export_schema` with `source: "draft"`. Check that its chart contains `assets/cash/payments`, its ledger entry types include `allocate_order`, and its `payments.types` include `order_payment`, `pay_merchant`, `pay_driver` and `pay_tax`. Keep these definitions in the draft. If any are missing in a payments-enabled workspace, use a fresh project key for the Delivery Service example.

If `create_project` or `deploy_project` reports “Payments are not enabled for this workspace,” use the [ledger-only marketplace payout](#example-marketplace-payout). For a new ledger-only project, pass only `schemaKey` to `create_project`. For an existing project, keep its chart and model provider transfers in `ledgerEntries.types`.

If an existing draft has named customer entities, update their references in all retained scenarios to `customer`. Keep each payment’s `ik`. Set `flow` to the following object. Use each complete scenario below as an element of `scenes`. **Deliver an order** already exists in the base, so replace that scenario by name. Add the two new scenarios and pass the entire Schema to `save_schema_draft`. Each scenario starts with zero balances.

```json payment-flow
{
  "cashAccounts": [
    {
      "path": "assets/cash/payments"
    }
  ],
  "entities": [
    {
      "key": "customer",
      "name": "Customer",
      "relationship": "sender"
    },
    {
      "key": "merchant",
      "name": "Merchant",
      "relationship": "receiver"
    },
    {
      "key": "driver",
      "name": "Driver",
      "relationship": "receiver"
    },
    {
      "key": "tax",
      "name": "Tax authority",
      "relationship": "receiver"
    }
  ]
}
```

### Collect and distribute one order

The customer pays $100. The allocation assigns $70 to the merchant, $15 to the driver and $5 to the tax authority. The service earns $10 before fees. Each ACH declaration specifies the business’s total debit, including the fee. The recipient receives the principal at initiation.

```json payment-scene
{
  "name": "Deliver an order",
  "payments": [
    {
      "ik": "order-1-1",
      "type": "order_payment",
      "typeVersion": 1,
      "parameters": { "amount": "10000" },
      "entity": "customer"
    },
    {
      "ik": "merchant-payout-1",
      "type": "pay_merchant",
      "typeVersion": 1,
      "parameters": { "amount": "7068" },
      "entity": "merchant"
    },
    {
      "ik": "driver-payout-1",
      "type": "pay_driver",
      "typeVersion": 1,
      "parameters": { "amount": "1554" },
      "entity": "driver"
    },
    {
      "ik": "tax-payout-1",
      "type": "pay_tax",
      "typeVersion": 1,
      "parameters": { "amount": "551" },
      "entity": "tax"
    }
  ],
  "events": [
    {
      "eventType": "payment",
      "description": "The customer initiates a $100 payment",
      "payment": { "ik": "order-1-1", "event": "initiated" }
    },
    {
      "eventType": "payment",
      "description": "Settle the payment and deduct the Fragment fee",
      "payment": { "ik": "order-1-1", "event": "settled" }
    },
    {
      "eventType": "entry",
      "description": "Allocate funds for merchant, driver, taxes, and service fees",
      "entry": {
        "type": "allocate_order",
        "parameters": {
          "amount": "10000",
          "merchant": "7000",
          "driver": "1500",
          "tax": "500"
        }
      }
    },
    {
      "eventType": "payment",
      "description": "Delivery Service pays the merchant $70",
      "payment": { "ik": "merchant-payout-1", "event": "initiated" }
    },
    {
      "eventType": "payment",
      "description": "The merchant payout settles",
      "payment": { "ik": "merchant-payout-1", "event": "settled" }
    },
    {
      "eventType": "payment",
      "description": "Delivery Service pays the driver $15",
      "payment": { "ik": "driver-payout-1", "event": "initiated" }
    },
    {
      "eventType": "payment",
      "description": "The driver payout settles",
      "payment": { "ik": "driver-payout-1", "event": "settled" }
    },
    {
      "eventType": "payment",
      "description": "Delivery Service pays $5 in taxes",
      "payment": { "ik": "tax-payout-1", "event": "initiated" }
    },
    {
      "eventType": "payment",
      "description": "The tax payout settles",
      "payment": { "ik": "tax-payout-1", "event": "settled" }
    }
  ]
}
```

| Step                        | External transfer in Flow 1 | Payment account after the step | Other postings in Flow 2                                        |
| --------------------------- | --------------------------- | -----------------------------: | --------------------------------------------------------------- |
| 1. Initiate order           | —                           |                          $0.00 | Pending payments and orders payable rise $100.                  |
| 2. Settle order             | Customer → business $100    |                         $96.80 | Clear pending payments. Record the $3.20 card fee.              |
| 3. Allocate order           | —                           |                         $96.80 | Clear orders payable. Record the three payables and $10 income. |
| 4. Initiate merchant payout | Business → merchant $70     |                         $26.12 | Clear $70 payable. Record a $0.68 fee.                          |
| 5. Settle merchant payout   | —                           |                         $26.12 | Balances carry forward.                                         |
| 6. Initiate driver payout   | Business → driver $15       |                         $10.58 | Clear $15 payable. Record a $0.54 fee.                          |
| 7. Settle driver payout     | —                           |                         $10.58 | Balances carry forward.                                         |
| 8. Initiate tax payout      | Business → tax authority $5 |                          $5.07 | Clear $5 payable. Record a $0.51 fee.                           |
| 9. Settle tax payout        | —                           |                          $5.07 | All three recipient payables are zero.                          |

### Return part of a payment

Give each refund request its own IK. Here the second request deliberately exceeds the refundable amount. The third request can still succeed.

```json payment-scene
{
  "name": "Partial customer refunds",
  "payments": [
    {
      "ik": "refund-order",
      "type": "order_payment",
      "entity": "customer",
      "parameters": { "amount": "10000" },
      "refunds": [
        { "ik": "first", "amount": "3000" },
        { "ik": "too-large", "amount": "8000" },
        { "ik": "last", "amount": "2000" }
      ]
    }
  ],
  "events": [
    {
      "eventType": "payment",
      "description": "The customer places a $100 order.",
      "payment": { "ik": "refund-order", "event": "initiated" }
    },
    {
      "eventType": "payment",
      "description": "The customer pays $100.",
      "payment": { "ik": "refund-order", "event": "settled" }
    },
    {
      "eventType": "payment",
      "description": "Return $30 to the customer.",
      "payment": {
        "ik": "refund-order",
        "event": "refund_initiated",
        "refundIk": "first"
      }
    },
    {
      "eventType": "payment",
      "description": "Request another $80 with $70 left.",
      "payment": {
        "ik": "refund-order",
        "event": "refund_initiated",
        "refundIk": "too-large"
      }
    },
    {
      "eventType": "payment",
      "description": "Return another $20 to the customer.",
      "payment": {
        "ik": "refund-order",
        "event": "refund_initiated",
        "refundIk": "last"
      }
    }
  ]
}
```

| Step                   | External transfer in Flow 1 | Payment account | Orders payable | Left to refund |
| ---------------------- | --------------------------- | --------------: | -------------: | -------------: |
| 1. Initiate            | —                           |           $0.00 |           $100 |              — |
| 2. Settle              | Customer → business $100    |          $96.80 |           $100 |           $100 |
| 3. Refund `first`      | Business → Customer $30     |          $66.80 |            $70 |            $70 |
| 4. Request `too-large` | —                           |          $66.80 |            $70 |            $70 |
| 5. Refund `last`       | Business → Customer $20     |          $46.80 |            $50 |            $50 |

Call `verify_schema`. Expect `valid: true`, empty `errors` and a `scenarioErrors` item for step 4, payment `refund-order` and refund `too-large`. Its outcome is `rejected` and its code is `payment_refund_amount_too_large`. Call `get_balances_at_step` at steps 3, 4 and 5. Steps 3 and 4 have identical ledger balances. Step 5 lowers cash by $20. The same rule applies in a schema without Flow.

### Open, contest and reverse a chargeback

Use one case ID throughout the dispute. Flow 1 shows the disputed principal moving between the customer and the business. Flow 2 also shows the fee charged when the case opens, the contest fee and the contest fee credit on a win.

```json payment-scene
{
  "name": "Contest a chargeback",
  "payments": [
    {
      "ik": "disputed-order",
      "type": "order_payment",
      "entity": "customer",
      "parameters": { "amount": "20000" },
      "chargebacks": [{ "id": "case-a", "amount": "4000" }]
    }
  ],
  "events": [
    {
      "eventType": "payment",
      "description": "The customer places a $200 order.",
      "payment": { "ik": "disputed-order", "event": "initiated" }
    },
    {
      "eventType": "payment",
      "description": "The customer pays $200.",
      "payment": { "ik": "disputed-order", "event": "settled" }
    },
    {
      "eventType": "payment",
      "description": "The customer disputes $40.",
      "payment": {
        "ik": "disputed-order",
        "event": "chargeback_settled",
        "chargebackId": "case-a"
      }
    },
    {
      "eventType": "payment",
      "description": "Contest the $40 dispute.",
      "payment": {
        "ik": "disputed-order",
        "event": "chargeback_countered",
        "chargebackId": "case-a"
      }
    },
    {
      "eventType": "payment",
      "description": "Win the dispute and recover the $40.",
      "payment": {
        "ik": "disputed-order",
        "event": "chargeback_reversed",
        "chargebackId": "case-a"
      }
    }
  ]
}
```

| Step                | External transfer in Flow 1 | Payment account | Other postings in Flow 2                                                                  |
| ------------------- | --------------------------- | --------------: | ----------------------------------------------------------------------------------------- |
| 1. Initiate         | —                           |           $0.00 | Pending payments and orders payable rise $200.                                            |
| 2. Settle           | Customer → business $200    |         $193.90 | Clear pending payments and record the $6.10 card fee.                                     |
| 3. Open `case-a`    | Business → Customer $40     |         $138.90 | Pending payments rises $40. Chargeback fees rise $15.                                     |
| 4. Contest `case-a` | —                           |         $123.90 | Chargeback fees rise another $15.                                                         |
| 5. Reverse `case-a` | Customer → business $40     |         $178.90 | Clear the $40 pending balance and credit the $15 contest fee. Chargeback fees end at $15. |

Click any row or focus it and press Enter to inspect that step’s balances. The pen opens the step details. Flow 1 playback visits external transfers. Flow 2 visits every step, including fee-only postings, replays and rejections. A rejected request has known zero movement. A missing amount or an unresolved cash account still needs a correction before the Flow can explain it.

## How to Display A Third Party Payment Processor (non Fragment) fee

Follow the existing entries. Do not split a settlement or invent a fee entry to change the animation.

Suppose the customer pays $100 and Stripe takes $3.20. For Stripe, use ordinary entry events. The cash postings determine what appears.

| What the ledger posts                                                                                   | What the user sees                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One settlement increases listed cash by $96.80 and records a $3.20 fee.                                 | $96.80 moves from Customer to the business. Set `entity` to `customer`. The fee appears in the ledger.                                                    |
| A collection increases listed cash by $100. A later entry pays Stripe $3.20 from listed cash.           | $100 moves from Customer to the business. Then $3.20 moves from the business to Stripe. Confirm Stripe as a `receiver` and use `stripe` on the fee event. |
| A collection increases listed cash by $100. A later entry allocates a fee without changing listed cash. | $100 moves from Customer to the business. Zoom 2 shows the allocation. Omit `entity` on the allocation.                                                   |

If both the Stripe balance and bank account count as cash, moving $96.80 between them draws no transfer.
If the only entry records a bank deposit from Stripe, confirm Stripe as the sender. That deposit alone cannot establish the customer’s gross payment.

For a $100 Fragment payment, the map shows the full $100 collection even when settlement includes the fee.
Cash increases by $96.80. Naming a third-party fee account does not trigger this behavior.

## Verify a draft

`verify_schema` reads the current Schema Designer draft by `schemaKey`. It cannot check unsaved JSON.

1. Call `select_project` to find the project’s `schemaKey`. For a new project, call `create_project` first.
2. Call `export_schema` with that `schemaKey` and `source: "draft"`. Start from a fresh export so you preserve other edits.
3. Check the proposed JSON against the approved entities, cash paths and expected movements. Send the complete Schema as `json` to `save_schema_draft`. This replaces the Designer draft and deploys nothing.
4. Call `verify_schema` with the same `schemaKey`. Read `valid` and every item in `errors`. Inspect `scenarioErrors` separately for rejected, blocked or unevaluable steps. A successful save doesn’t guarantee a valid flow.
5. Follow each error’s `path` and `message`. Correct the draft, save it and verify again until `valid` is `true` and `errors` is empty.

If the draft cannot be exported, use `get_schema_draft` to read the latest saved JSON. Check for newer Designer edits before replacing it.

| Verification message                                              | What to check                                                                                                |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| “Describe this step of the flow.”                                 | Add a description at the reported event path.                                                                |
| “Cash account … must be an asset account.”                        | Find the asset account where the entry posts cash. Replace the reported path in `flow.cashAccounts`.         |
| “Set entity to the external counterparty for this cash movement.” | Find the party that paid or received cash. Put its key on the entry event or simulated payment.              |
| “Remove entity because there is no external cash movement.”       | Check the cash paths and net change before removing the key.                                                 |
| “Cannot resolve the cash movement.”                               | Read the reason after this sentence. Check the referenced type, version, parameters, amounts and currencies. |

In the marketplace example, `customer_id` selects the ledger account `liabilities/customers:{{customer_id}}`.
The separate field `"entity": "customer"` selects the Customer box. Different customer accounts can share that box.

If `customer_id` is missing, the simulator cannot post the entire entry, even without a flow.
With a flow, verification reports that it cannot calculate a movement from the unposted entry.

```json
{
  "valid": false,
  "errors": [
    {
      "path": ["scenes", 0, "events", 0],
      "message": "Cannot resolve the cash movement. All parameters must be filled in"
    }
  ]
}
```

The path points to the first event of the first scenario. Restore `customer_id` in that event’s `entry.parameters`.

After saving, call `get_scenario` with `schemaKey` to get current scenario IDs. They change on each save.
Call `get_balances_at_step` with `schemaKey`, `scenarioId` and a one-based `stepIndex` to check the ledger balances.

In the dashboard, open the scenario’s Flow tab. Compare each transfer with the user’s expected payer, recipient, amount and timing.
If a transfer is missing, check which account received the posting. A valid flow can still omit a cash account.

## Example marketplace payout

This example uses ordinary ledger entries without Fragment Payments. The marketplace collects $100, earns $10 and pays the seller $90. Use a separate project if the user wants to try it.

- Customer is a `sender` because the customer pays the marketplace. One Customer box represents all buyers.
- Seller is a `receiver` because the marketplace pays the seller. The seller receives cash only at payout.
- The marketplace owns the ledger, so it already has the center box. Its $10 fee is income.
- `assets/bank` is the only cash account. The customer and seller liabilities track amounts owed.

| Step     | Transfer                                                        | Bank balance | Customer balance | Seller balance |
| -------- | --------------------------------------------------------------- | ------------ | ---------------- | -------------- |
| Collect  | Customer pays the marketplace $100.                             | $100         | −$100            | $0             |
| Allocate | No transfer. The marketplace owes the seller $90 and earns $10. | $100         | −$100            | $0             |
| Pay out  | The marketplace pays the seller $90.                            | $10          | −$100            | $90            |

```json schema
{
  "key": "marketplace",
  "chartOfAccounts": {
    "defaultCurrency": {
      "code": "USD"
    },
    "defaultCurrencyMode": "single",
    "defaultConsistencyConfig": {
      "totalBalanceUpdates": "strong"
    },
    "accounts": [
      {
        "key": "assets",
        "type": "asset",
        "children": [
          {
            "key": "bank"
          }
        ]
      },
      {
        "key": "liabilities",
        "type": "liability",
        "children": [
          {
            "key": "customers",
            "template": true
          },
          {
            "key": "sellers",
            "template": true
          }
        ]
      },
      {
        "key": "income",
        "type": "income",
        "children": [
          {
            "key": "fees"
          }
        ]
      }
    ]
  },
  "flow": {
    "cashAccounts": [
      {
        "path": "assets/bank"
      }
    ],
    "entities": [
      {
        "key": "customer",
        "name": "Customer",
        "relationship": "sender"
      },
      {
        "key": "seller",
        "name": "Seller",
        "relationship": "receiver"
      }
    ]
  },
  "ledgerEntries": {
    "types": [
      {
        "type": "order_paid",
        "typeVersion": 1,
        "lines": [
          {
            "key": "bank",
            "account": {
              "path": "assets/bank"
            },
            "amount": "{{amount}}"
          },
          {
            "key": "customer",
            "account": {
              "path": "liabilities/customers:{{customer_id}}"
            },
            "amount": "{{amount}}"
          }
        ]
      },
      {
        "type": "order_allocated",
        "typeVersion": 1,
        "lines": [
          {
            "key": "customer",
            "account": {
              "path": "liabilities/customers:{{customer_id}}"
            },
            "amount": "-{{seller_amount}} - {{fee}}"
          },
          {
            "key": "seller",
            "account": {
              "path": "liabilities/sellers:{{seller_id}}"
            },
            "amount": "{{seller_amount}}"
          },
          {
            "key": "fee",
            "account": {
              "path": "income/fees"
            },
            "amount": "{{fee}}"
          }
        ]
      },
      {
        "type": "seller_paid",
        "typeVersion": 1,
        "lines": [
          {
            "key": "seller",
            "account": {
              "path": "liabilities/sellers:{{seller_id}}"
            },
            "amount": "-{{amount}}"
          },
          {
            "key": "bank",
            "account": {
              "path": "assets/bank"
            },
            "amount": "-{{amount}}"
          }
        ]
      }
    ]
  },
  "scenes": [
    {
      "name": "Collect an order payment and pay the seller",
      "events": [
        {
          "eventType": "entry",
          "description": "The customer pays $100 for an order.",
          "entry": {
            "type": "order_paid",
            "typeVersion": 1,
            "parameters": {
              "customer_id": "customer_1",
              "amount": "10000"
            }
          },
          "entity": "customer"
        },
        {
          "eventType": "entry",
          "description": "The marketplace owes the seller $90 and earns a $10 fee.",
          "entry": {
            "type": "order_allocated",
            "typeVersion": 1,
            "parameters": {
              "customer_id": "customer_1",
              "seller_id": "seller_1",
              "seller_amount": "9000",
              "fee": "1000"
            }
          }
        },
        {
          "eventType": "entry",
          "description": "The marketplace pays the seller $90.",
          "entry": {
            "type": "seller_paid",
            "typeVersion": 1,
            "parameters": {
              "seller_id": "seller_1",
              "amount": "9000"
            }
          },
          "entity": "seller"
        }
      ]
    }
  ]
}
```

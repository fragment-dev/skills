---
name: fragment-payment-scenarios
description: "Model card collections, ACH payouts, refunds and disputes in a draft. Inspect payment state, balances and rejected steps through MCP."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Payment Scenarios

Declare each payment once in `scenes[].payments`. Its `ik` identifies the payment within the scenario. Set `type`, `parameters`, and the `typeVersion` when using a specific version. Set `entity` to the payer or recipient when the payment moves cash in a Flow. The $100 and $200 orders in the Delivery Service batch share the `customer` entity. Each payment has its own `ik`.

Put each lifecycle event in `scenes[].events` with `eventType: "payment"`, the parent payment IK and the event name. Interleave ordinary ledger entries in this array. The simulator processes events in array order. Declaring a refund or chargeback has no effect until its event runs. Amounts are strings containing integer minor units. The complete examples include account definitions through their shared Delivery Service base. [Funds Flows](https://fragment.dev/skills/mcp-guides/flows.md#shared-runnable-base)

## Choose the event

| Operation              | Events and effects                                                                                                                                                                                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Originated card pay-in | `initiated` posts the type’s initiation entry when defined. `settled` collects the gross amount and records the fee. A type with an initiation entry requires that step before settlement. `failed` applies the type’s failure accounting to an unsettled attempt.                  |
| Originated ACH payout  | `initiated` debits the payment account for the recipient’s principal and the fee. `settled` completes the payout. A `failed` attempt reverses its initiation. A `returned` payout restores principal after settlement.                                                              |
| Partial or full refund | Declare `{ "ik": "r1", "amount": "3000" }` in the payment’s `refunds`. A refund may supply its own `parameters`. Reference `"refundIk": "r1"` in `refund_initiated` and any matching `refund_failed`. A failed refund restores that amount once.                                    |
| Chargeback             | Declare `{ "id": "case-a", "amount": "4000" }` in `chargebacks`. Reuse `"chargebackId": "case-a"` in `chargeback_settled` (open), `chargeback_countered` (contest), and `chargeback_reversed` (win) or `chargeback_lost`. A loss records the outcome with zero additional postings. |

A refund requires a settled card pay-in, a positive amount within the refundable remainder and sufficient payment-account funds. A payment accepts up to ten distinct refund requests. A retry with the same IK and request replays its prior result. An open or lost chargeback prevents new refunds. When a payment has two open cases, reversing one leaves the other open. The rejection identifies the blocking case. Received ACH payments and reconciliation are outside the scenario simulator.

## Read the result

1. Export the current draft with `export_schema` and `source: "draft"`. Change the declarations and event order in the JSON and call `save_schema_draft` with the whole schema.
2. Call `get_scenario` with the schema key to list scenarios. Use the returned ID to get the declarations, descriptions, event references and outcomes for that scenario.
3. Call `verify_schema`. Read schema and Flow diagnostics in `errors`. Read scenario execution diagnostics in `scenarioErrors`, including when the schema has no Flow.
4. Use `get_balances_at_step` at the previous and current step. The step index is one-based. Step zero gives the starting balances. A balance prefix such as `assets/cash/payments` filters the balances and keeps all errors through that step.

| Outcome              | How to inspect it                                                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accepted`           | Compare posted lines and balances with the intended principal, fee or release. A state-only event can succeed with zero postings.                  |
| `replay`             | Check that the prior payment state and balances carry forward.                                                                                     |
| `rejected`           | Inspect the rule code, payment IK, child reference and message. Balances carry forward.                                                            |
| `blocked`            | Follow `prerequisiteStepIndex` to the earlier operation. A failed prerequisite has no effect on unrelated payments or independent refund requests. |
| `unable_to_simulate` | Resolve the missing payment, amount, account or expression. Flow reports unresolved cash when the simulator cannot evaluate the posting.           |

Preserve a rejection the user requested. Verify its exact step and code, compare balances on either side, and inspect the next intended success. For an unexpected rejection, fix the declaration or sequence and repeat the check.

## Open an existing scenario

Opening a legacy full refund gives it a stable refund IK and fixes its amount at the original payment amount. A matching failure uses the same IK. The next save persists these values. Changing the parent amount later revalidates the stored refund. If conversion cannot resolve the old amount, inspect the flagged step and supply the intended amount on the refund.

Edit payment scenarios through MCP. The dashboard lets a reader select every step, inspect details with the pen and highlight related rows by hovering or focusing on a payment. Ledger-only scenarios retain their editing controls.

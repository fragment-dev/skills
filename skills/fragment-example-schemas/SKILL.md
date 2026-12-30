---
name: fragment-example-schemas
description: "The built-in example schemas, how to pick one for the user's business, and how to instantiate a project from it."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Starting From an Example Use-Case Schema

Fragment ships a small library of complete, deployable example Schemas. Each has a
full chart of accounts, entry types, and simulation scenarios for a common
money-movement business. When a user's business resembles one of these, starting
from the example is faster than building from an empty project. The
double-entry structure, balancing rules, and guard conditions are already worked
out and exercised by scenarios.

Instantiate one by passing the optional `example` argument to `create_project`:

- `schemaKey` is the new project's key. Confirm it with the user first.
- `example` is one of the values below.

This copies the example under the user's `schemaKey`, stores an initial version (v1), and opens it in the designer.
Then edit the Schema as JSON: call `export_schema` with `source: "draft"`, change the JSON, and call `save_schema_draft`.
[Ledger Fundamentals](https://fragment.dev/skills/mcp-guides/basics.md#edit-a-schema-through-mcp) describes the loop.
Example scenarios are in the `scenes` array of the JSON. `get_scenario` lists them.
If none of the examples fit, call `create_project` without `example` for an empty starter chart.
To start from a Schema the user already has, pass `create_project`'s `schema` argument instead of `example`.
It takes the Schema JSON as an object, such as `export_schema` output or a Schema file.

Choose the small flow with the user before selecting an example.
Read the relevant accounts, entries, and scenarios as references; a complete template does not expand the agreed scope.
For local CLI modeling, adapt only those definitions into the project's schema.
For an approved MCP project import, review and adapt the example with the user before integration.

## Choosing an example

Match on how money flows in the user's business. Industry labels can mislead.

### `patient-billing`: medical practice billing

Billing for medical practices. It lets a practice track what insurance and
patients owe, collect payments, and resolve outstanding balances.

Use it if the business bills for services that a payer (insurer) and a
customer share, with the split decided after the service.

Includes: `charge_insured_encounter` / `charge_self_pay_encounter`,
`payer_decision_received` and its corrections, `contractual_adjustment`,
`patient_payment_captured` / `_allocated`, patient refunds, payer remittance and
deposit matching, and processor payouts. Scenarios cover an encounter paid in
full, a payer correction after the patient paid, and a failed refund retried.

### `insurance-billing`: premiums, carriers, and producers

Billing and payments for insurance businesses. It lets them collect premiums,
track policy balances, and pay carriers and producers the right amounts.

Use it if the business collects money on behalf of another party and remits it,
keeping fees and taxes apart.

Includes: `policy_bound`, `payment_received`, `carrier_paid`,
`carrier_return_received`, `earned_fees_transferred`, `tax_paid`,
`policy_cancelled`, and `refund_paid`. Scenarios cover a premium collected and
paid out, a mid-term cancellation with a refund, and installments.

### `health-plan-payments`: employer-funded claims

Financial administration for employer health plans. It lets an administrator
collect employer funding, track available funds, and pay claims, premiums, and
service providers.

Use it if the business pays bills out of funds a client deposits, and bills must
wait when funds run short.

Includes: `employer_invoiced`, `employer_paid`, `bill_approved` /
`bill_approved_waiting_for_funds`, `bill_paid`, `bill_payment_returned`,
`deposit_matched` / `deposit_unmatched`, `fee_collected`, and bill cancellations.
Scenarios cover a funded claim, a claim waiting on funding, a vendor refund, and
matching an unreferenced deposit.

### `restaurant-bookkeeping`: restaurant accounting

Accounting built into a restaurant's existing tools. It lets owners understand
their profit, track cash, and pay supplier bills without assembling the books
from sales, payroll, purchasing, and bank exports.

Use it if the business takes card and cash sales, runs payroll with tips, and
buys inventory on supplier credit.

Includes: `sale_paid_by_card` / `sale_paid_in_cash`, `refund_given`,
`card_payout_received`, `cash_count_difference`, `cash_deposited`,
`payroll_run_posted`, `payroll_paid_to_employees`, `payroll_taxes_paid`,
`tips_paid_through_payroll`, `supplier_bill_received` / `_paid`,
`supplier_credit_received`, and `inventory_used`. Scenarios cover card sales with
a partial refund, a cash drawer shortage, card tips paid through payroll, and
buying and using ingredients.

### `hotel-accounting`: guest folios and deposits

Accounting for hotel operations. It lets a hotel manage guest and company bills,
account for deposits and refunds, and reconcile booking revenue with the money
it receives.

Use it if the business charges per stay or booking and moves balances between
the guest, a company, and booking sites.

Includes: `night_charged`, `extra_charged`, `deposit_received` / `_used` /
`_refunded`, `guest_paid`, `bill_moved_to_company` / `_to_booking_site`,
`company_paid`, `booking_site_paid`, and `card_payout_received`. Scenarios cover
an unused prepaid night refunded, a split company and guest bill, and a booking
site paying net of commission.

### `property-accounting`: property management trust accounting

Accounting for property managers. It lets them track rental income and
expenses, calculate what each owner is owed, and produce statements and
distributions.

Use it if the business holds money for owners, takes a management fee, and pays
out what remains.

Includes: `rent_collected`, `security_deposit_collected`, `booking_earned` /
`booking_payment_collected`, `channel_settlement_received`,
`management_fee_assessed`, `vendor_bill_funded` / `_paid`,
`owner_contribution_received`, `owner_payout_sent` / `_returned`, and
`taxes_remitted`. Scenarios cover a new lease, a short-term rental booking, and a
repair bill the owner tops up.

### `freight-billing`: loads, carriers, and margin

Billing and payments for freight businesses. It lets them invoice customers,
track carrier and partner bills, and see the margin and payment status of each
shipment.

Use it if the business resells a service bought from a third party and tracks
margin per job.

Includes: `load_revenue_recognized`, `load_carrier_cost_accrued`, customer
invoices, payments, credits and refunds, carrier bills (including quick pay and
advances), and additional charges on both sides. Scenarios cover a load with an
extra charge, one check paying two invoices, and quick pay.

### `marketplace-payouts`: seller balances and payouts

Financial accounts for marketplace sellers. They let sellers see their earnings,
available balances, fees, refunds, and payouts while the platform tracks what it
owes them.

Use it if the business collects from buyers and pays many sellers out of
per-seller balances.

Includes: `payment_captured`, `collection_settled`, `seller_proceeds_released`,
`refund_approved` / `refund_sent`, and `payout_sent` / `payout_returned`.
Scenarios cover two payouts from one balance, a returned payout retried, and a
seller reserve funding a refund.

### `cross-border-transfers`: FX and international payouts

Transfers and wallets for moving money across countries and currencies. They let
customers fund transfers, convert currencies, and track payments while the
platform manages balances, payouts, and returns across providers.

Use it if money comes in one currency and goes out in another.

Includes: `collection_received`, `conversion_committed`, `fx_trade_settled`,
`conversion_margin_realized`, `payout_sent` / `payout_returned`, and
`transfer_completed`. Scenarios cover a USD-to-MXN transfer, a returned payout
retried, and margin earned on conversion.

### `quickstart-schema`: minimal starter

A minimal schema with `assets`, `liabilities`, `income`, and `expense` accounts, one entry type, and a scenario.
Download the [public example](https://fragment.dev/quickstart-schema.json) for local modeling, then adapt it to the agreed flow.
The [coding-agent quickstart](https://fragment.dev/skills/quickstart.md) guides that process.
This is the whole Schema. A scenario event names an entry type and sets its parameters:

```json schema
{
  "key": "quickstart-schema",
  "name": "quickstart-schema",
  "chartOfAccounts": {
    "defaultConsistencyConfig": {
      "totalBalanceUpdates": "strong"
    },
    "defaultCurrencyMode": "single",
    "defaultCurrency": {
      "code": "USD"
    },
    "accounts": [
      {
        "key": "assets",
        "type": "asset"
      },
      {
        "key": "liabilities",
        "type": "liability"
      },
      {
        "key": "income",
        "type": "income"
      },
      {
        "key": "expense",
        "type": "expense"
      }
    ]
  },
  "ledgerEntries": {
    "types": [
      {
        "type": "simple-entry",
        "lines": [
          {
            "key": "line-WPZ6bsw08YyW",
            "account": {
              "path": "assets"
            },
            "currency": {
              "code": "USD"
            },
            "amount": "{{gross_amount}}"
          },
          {
            "key": "line-m4spJaQWFqnw",
            "account": {
              "path": "liabilities"
            },
            "currency": {
              "code": "USD"
            },
            "amount": "{{gross_amount}}-{{fee_revenue}}"
          },
          {
            "key": "line-bvZiWSE69k4m",
            "account": {
              "path": "income"
            },
            "currency": {
              "code": "USD"
            },
            "amount": "{{fee_revenue}}"
          }
        ]
      }
    ]
  },
  "scenes": [
    {
      "name": "Simple Scenario",
      "events": [
        {
          "eventType": "entry",
          "entry": {
            "type": "simple-entry",
            "typeVersion": 1,
            "parameters": {
              "fee_revenue": "250",
              "gross_amount": "10000"
            }
          }
        }
      ]
    }
  ]
}
```

## When none fit

Start from the minimal local schema, or use `create_project` for an approved new MCP project.
Model only the selected event. Use the [patterns](https://fragment.dev/skills/mcp-guides/patterns.md) and [fundamentals](https://fragment.dev/skills/mcp-guides/basics.md) as references.

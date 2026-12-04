<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# B2B Invoicing and Receivables

## Account Structure

Track the invoice lifecycle using sub-accounts for aging:

assets/
cash
receivables/
buyer (template)
upcoming — invoiced but not yet due
due — payment due now
past-due — overdue
late-fee — accrued late fees
liabilities/
payables/merchant (template) — owed to merchants
funding — capital injected
income/
mdr — merchant discount revenue
late-fee
expense/
bad-debt — uncollectible write-offs

## Entry Types

### Create Invoice

Book the receivable and merchant payable simultaneously:
invoice_sent:
assets/receivables/buyer:{{buyer_id}}/upcoming {{invoice_amount}}
liabilities/payables/merchant:{{merchant_id}} {{invoice_amount}}

### Mark as Due (internal reclassification)

Move from upcoming to due when payment date arrives:
mark_as_due:
assets/receivables/buyer:{{buyer_id}}/upcoming -{{amount}}
assets/receivables/buyer:{{buyer_id}}/due {{amount}}

No external money moves — this is a lifecycle state change within the asset tree.

### Buyer Payment

buyer_payment:
assets/cash {{amount}}
assets/receivables/buyer:{{buyer_id}}/due -{{amount}}

### Merchant Advance (factoring)

Pay the merchant before the buyer pays, taking a discount:
merchant_advance:
assets/cash -{{payout_amount}}
liabilities/payables/merchant:{{merchant_id}} -{{payout_amount}} - {{mdr_amount}}
income/mdr {{mdr_amount}}

### Late Fee

late_fee:
assets/receivables/buyer:{{buyer_id}}/late-fee {{fee_amount}}
income/late-fee {{fee_amount}}

### Bad Debt Write-off

bad_debt_writeoff:
assets/receivables/buyer:{{buyer_id}}/due -{{due_amount}}
assets/receivables/buyer:{{buyer_id}}/upcoming -{{upcoming_amount}}
liabilities/payables/merchant:{{merchant_id}} -{{merchant_amount}}
expense/bad-debt {{due_amount}} + {{upcoming_amount}} - {{merchant_amount}}

## Tags

Use tags to track the invoice lifecycle (query all entries for a given invoice) and to categorize by business flow:
tags: [{ key: "invoice", value: "{{invoice_id}}" }, { key: "flow", value: "collections" }]

See the reconciliation guide for more on using tags with set_entry_tags.

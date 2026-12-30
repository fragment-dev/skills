---
name: fragment-invoicing
description: "Accounts receivable lifecycle, invoice aging, merchant advances, and bad debt write-offs, as Schema JSON."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# B2B Invoicing and Receivables

## Account Structure

Track the invoice lifecycle using sub-accounts for aging:

```text
assets/
  cash
  receivables/
    buyer (template)
      upcoming is invoiced but not yet due
      due is payment due now
      past-due is overdue
      late-fee is accrued late fees
liabilities/
  payables/merchant (template) is owed to merchants
  funding is capital injected
income/
  mdr is merchant discount revenue
  late-fee
expense/
  bad-debt is uncollectible write-offs
```

Add these accounts to `chartOfAccounts.accounts`:

```json account
{
  "key": "assets",
  "type": "asset",
  "children": [
    { "key": "cash" },
    {
      "key": "receivables",
      "children": [
        {
          "key": "buyer",
          "template": true,
          "children": [
            { "key": "upcoming" },
            { "key": "due" },
            { "key": "past-due" },
            { "key": "late-fee" }
          ]
        }
      ]
    }
  ]
}
```

```json account
{
  "key": "liabilities",
  "type": "liability",
  "children": [
    {
      "key": "payables",
      "children": [{ "key": "merchant", "template": true }]
    },
    { "key": "funding" }
  ]
}
```

```json account
{
  "key": "income",
  "type": "income",
  "children": [{ "key": "mdr" }, { "key": "late-fee" }]
}
```

```json account
{
  "key": "expense",
  "type": "expense",
  "children": [{ "key": "bad-debt" }]
}
```

## Entry Types

Add each entry type to `ledgerEntries.types`.

### Create Invoice

Book the receivable and merchant payable simultaneously.
The invoice tags make all entries for one invoice queryable:

```json entry
{
  "type": "invoice_sent",
  "typeVersion": 1,
  "tags": [
    { "key": "invoice", "value": "{{invoice_id}}" },
    { "key": "flow", "value": "collections" }
  ],
  "lines": [
    {
      "key": "receivable",
      "account": { "path": "assets/receivables/buyer:{{buyer_id}}/upcoming" },
      "amount": "{{invoice_amount}}"
    },
    {
      "key": "payable",
      "account": { "path": "liabilities/payables/merchant:{{merchant_id}}" },
      "amount": "{{invoice_amount}}"
    }
  ]
}
```

### Mark as Due (internal reclassification)

Move from upcoming to due when the payment date arrives.
No external money moves. This is a lifecycle state change within the asset tree:

```json entry
{
  "type": "mark_as_due",
  "typeVersion": 1,
  "lines": [
    {
      "key": "upcoming",
      "account": { "path": "assets/receivables/buyer:{{buyer_id}}/upcoming" },
      "amount": "-{{amount}}"
    },
    {
      "key": "due",
      "account": { "path": "assets/receivables/buyer:{{buyer_id}}/due" },
      "amount": "{{amount}}"
    }
  ]
}
```

### Buyer Payment

```json entry
{
  "type": "buyer_payment",
  "typeVersion": 1,
  "lines": [
    {
      "key": "cash",
      "account": { "path": "assets/cash" },
      "amount": "{{amount}}"
    },
    {
      "key": "due",
      "account": { "path": "assets/receivables/buyer:{{buyer_id}}/due" },
      "amount": "-{{amount}}"
    }
  ]
}
```

### Merchant Advance (factoring)

Pay the merchant before the buyer pays, taking a discount:

```json entry
{
  "type": "merchant_advance",
  "typeVersion": 1,
  "lines": [
    {
      "key": "cash",
      "account": { "path": "assets/cash" },
      "amount": "-{{payout_amount}}"
    },
    {
      "key": "payable",
      "account": { "path": "liabilities/payables/merchant:{{merchant_id}}" },
      "amount": "-{{payout_amount}} - {{mdr_amount}}"
    },
    {
      "key": "mdr",
      "account": { "path": "income/mdr" },
      "amount": "{{mdr_amount}}"
    }
  ]
}
```

### Late Fee

```json entry
{
  "type": "late_fee",
  "typeVersion": 1,
  "lines": [
    {
      "key": "receivable",
      "account": { "path": "assets/receivables/buyer:{{buyer_id}}/late-fee" },
      "amount": "{{fee_amount}}"
    },
    {
      "key": "income",
      "account": { "path": "income/late-fee" },
      "amount": "{{fee_amount}}"
    }
  ]
}
```

### Bad Debt Write-off

```json entry
{
  "type": "bad_debt_writeoff",
  "typeVersion": 1,
  "lines": [
    {
      "key": "due",
      "account": { "path": "assets/receivables/buyer:{{buyer_id}}/due" },
      "amount": "-{{due_amount}}"
    },
    {
      "key": "upcoming",
      "account": { "path": "assets/receivables/buyer:{{buyer_id}}/upcoming" },
      "amount": "-{{upcoming_amount}}"
    },
    {
      "key": "payable",
      "account": { "path": "liabilities/payables/merchant:{{merchant_id}}" },
      "amount": "-{{merchant_amount}}"
    },
    {
      "key": "bad-debt",
      "account": { "path": "expense/bad-debt" },
      "amount": "{{due_amount}} + {{upcoming_amount}} - {{merchant_amount}}"
    }
  ]
}
```

## Tags

Use tags to track the invoice lifecycle (query all entries for a given invoice) and to categorize by business flow.
The `invoice_sent` entry type above carries `invoice` and `flow` tags.
Add the same `invoice` tag to the other entry types of the lifecycle.
See the [reconciliation guide](https://fragment.dev/skills/mcp-guides/reconciliation.md#tags-for-querying) for more on tags.

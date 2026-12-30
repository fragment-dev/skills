---
name: fragment-multi-currency
description: "How to handle multiple currencies, custom assets (stocks, crypto), forex exposure, and the per-currency balancing rule in Schema JSON."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Multi-Currency and Custom Currencies

## Currency Modes

Each account has a `currencyMode`:

- `single`: Holds one currency. This is the default. Set the currency with `currency`.
- `multi`: Holds any number of currencies. Each entry line specifies its own.

Set both on the account in `chartOfAccounts.accounts`. A single-currency account names a built-in code or a custom currency:

```json account
{
  "key": "assets",
  "type": "asset",
  "currencyMode": "multi",
  "children": [
    {
      "key": "settlement",
      "children": [{ "key": "payables" }, { "key": "receivables" }]
    },
    {
      "key": "usd-cash",
      "currencyMode": "single",
      "currency": { "code": "USD" }
    },
    {
      "key": "aapl-holdings",
      "currencyMode": "single",
      "currency": { "code": "CUSTOM", "customCurrencyId": "AAPL" }
    }
  ]
}
```

## Parameterized Currencies

Currency codes in entry type lines can be parameterized.
This lets the same entry type handle any currency. The caller passes the currency code as a parameter:

```json snippet
{ "currency": { "code": "{{currency}}" } }
```

## Custom Currencies (Stocks, Crypto, Points)

For non-fiat assets, use custom currencies with the code `CUSTOM` and a `customCurrencyId`:

```json snippet
{ "currency": { "code": "CUSTOM", "customCurrencyId": "{{ticker}}" } }
```

The `customCurrencyId` is a string identifier for the asset, such as `AAPL`, `BTC` or `loyalty-points`.

Best practice: default entry type lines to `"code": "{{currency}}"` and `"customCurrencyId": "{{custom_currency_id}}"`, so the same entry type works for both built-in and custom currencies. When posting or simulating, omit `custom_currency_id` for standard currencies. It is optional.

## Per-Currency Balancing

The balancing rule (assets - liabilities = income - expenses) applies independently per currency. A USD asset line only balances against other USD lines.

Example: buying stock.

```json entry
{
  "type": "buy_shares",
  "typeVersion": 1,
  "lines": [
    {
      "key": "available",
      "account": { "path": "liabilities/users:{{user_id}}/available" },
      "currency": { "code": "USD" },
      "amount": "-{{usd_amount}}"
    },
    {
      "key": "pending",
      "account": { "path": "liabilities/users:{{user_id}}/pending" },
      "currency": { "code": "CUSTOM", "customCurrencyId": "{{ticker}}" },
      "amount": "{{shares}}"
    },
    {
      "key": "payables",
      "account": { "path": "assets/settlement/payables" },
      "currency": { "code": "USD" },
      "amount": "-{{usd_amount}}"
    },
    {
      "key": "receivables",
      "account": { "path": "assets/settlement/receivables" },
      "currency": { "code": "CUSTOM", "customCurrencyId": "{{ticker}}" },
      "amount": "{{shares}}"
    }
  ]
}
```

The USD side balances: -usd_amount (liability decrease) against -usd_amount (asset decrease).
The stock side balances: +shares (liability increase) against +shares (asset increase).

The user accounts need to hold both currencies:

```json account
{
  "key": "liabilities",
  "type": "liability",
  "currencyMode": "multi",
  "children": [
    {
      "key": "users",
      "template": true,
      "children": [{ "key": "available" }, { "key": "pending" }]
    },
    {
      "key": "payables",
      "children": [{ "key": "recipient", "template": true }]
    }
  ]
}
```

## Forex / FX Exposure Accounts

When converting between currencies, use an income `fx-exposure` account posted in both currencies.
The receivable holds the sending amount plus the fee, so the sender currency balances:

```json entry
{
  "type": "initiate_transfer",
  "typeVersion": 1,
  "lines": [
    {
      "key": "receivable",
      "account": { "path": "assets/receivables/user:{{sender_id}}" },
      "currency": { "code": "{{sender_currency}}" },
      "amount": "{{sending_amount}} + {{fee_amount}}"
    },
    {
      "key": "payable",
      "account": { "path": "liabilities/payables/recipient:{{recipient_id}}" },
      "currency": { "code": "{{receiving_currency}}" },
      "amount": "{{receiving_amount}}"
    },
    {
      "key": "exposure-sent",
      "account": { "path": "income/fx-exposure" },
      "currency": { "code": "{{sender_currency}}" },
      "amount": "{{sending_amount}}"
    },
    {
      "key": "exposure-received",
      "account": { "path": "income/fx-exposure" },
      "currency": { "code": "{{receiving_currency}}" },
      "amount": "-{{receiving_amount}}"
    },
    {
      "key": "fees",
      "account": { "path": "income/transfer-fees" },
      "currency": { "code": "{{sender_currency}}" },
      "amount": "{{fee_amount}}"
    }
  ]
}
```

These accounts hold the lines of the transfer:

```json account
{
  "key": "income",
  "type": "income",
  "currencyMode": "multi",
  "children": [{ "key": "fx-exposure" }, { "key": "transfer-fees" }]
}
```

The `fx-exposure` account tracks net currency position. Its multi-currency balance equation shows the platform's exposure.
The `receivables/user` account needs `"template": true` and `"currencyMode": "multi"`:

```json account
{
  "key": "assets",
  "type": "asset",
  "children": [
    {
      "key": "receivables",
      "currencyMode": "multi",
      "children": [{ "key": "user", "template": true }]
    }
  ]
}
```

## Multi-Currency Account Queries

When you query a multi-currency account balance, you get a balance per currency. To convert to a single value, apply exchange rates externally.

## Recording Exchange Rates

Fragment does not store exchange rates, but you can record the rate at time of posting as tags on the entry type.
Pass the rate as a parameter when posting the entry. You can then reconstruct the exact rate used for any historical entry when auditing or reporting:

```json snippet
[
  { "key": "fx_rate", "value": "{{fx_rate}}" },
  { "key": "fx_rate_timestamp", "value": "{{fx_rate_timestamp}}" }
]
```

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Multi-Currency and Custom Currencies

## Currency Modes

Each account has a currency mode:

- single: Holds one currency (default). Set with set_account_currency.
- multi: Holds any number of currencies. Each entry line specifies its own.

Use set_account_currency_mode to switch:
set_account_currency_mode(accountId, "multi")

For single-currency accounts, set the currency:
set_account_currency(accountId, "USD")
set_account_currency(accountId, "CUSTOM", customCurrencyId: "AAPL")

## Parameterized Currencies

Currency codes in entry type lines can be parameterized:

"currency": {
"code": "{{currency}}"
}

This lets the same entry type handle any currency. The caller passes the currency code as a parameter.

## Custom Currencies (Stocks, Crypto, Points)

For non-fiat assets, use custom currencies with code "CUSTOM" and a customCurrencyId:

"currency": {
"code": "CUSTOM",
"customCurrencyId": "{{ticker}}"
}

The customCurrencyId is a string identifier for the asset (e.g. "AAPL", "BTC", "loyalty-points").

Best practice: when creating entry type lines (via add_entry_type or add_entry_line), default to currencyCode: "{{currency}}", customCurrencyId: "{{custom_currency_id}}" so the same entry type works for both built-in and custom currencies. When posting/simulating, omit custom_currency_id for standard currencies (it is optional).

## Per-Currency Balancing

The balancing rule (assets - liabilities = income - expenses) applies independently per currency. A USD asset line only balances against other USD lines.

Example — buying stock:
buy_shares:
liabilities/users:{{user_id}}/available -{{usd_amount}} (USD)
liabilities/users:{{user_id}}/pending {{shares}} (CUSTOM:{{ticker}})
assets/settlement/payables -{{usd_amount}} (USD)
assets/settlement/receivables {{shares}} (CUSTOM:{{ticker}})

USD side: -usd_amount (liability decrease) vs -usd_amount (asset decrease) -> balanced
Stock side: +shares (liability increase) vs +shares (asset increase) -> balanced

## Forex / FX Exposure Accounts

When converting between currencies, use an income/fx-exposure account posted in both currencies:

initiate_transfer:
assets/receivables/user:{{sender_id}} {{sending_amount}} (sender_currency)
liabilities/payables/recipient:{{id}} {{receiving_amount}} (receiving_currency)
income/fx-exposure {{sending_amount}} (sender_currency)
income/fx-exposure -{{receiving_amount}} (receiving_currency)
income/transfer-fees {{fee_amount}} (sender_currency)

The fx-exposure account tracks net currency position. Its multi-currency balance equation shows the platform's exposure.

## Multi-Currency Account Queries

When you query a multi-currency account balance, you get a balance per currency. To convert to a single value, apply exchange rates externally.

## Recording Exchange Rates

Fragment does not store exchange rates, but you can record the rate at time of posting as a tag on the entry type:

{key: "fx_rate", value: "{{fx_rate}}"}
{key: "fx_rate_timestamp", value: "{{fx_rate_timestamp}}"}

This lets you reconstruct the exact rate used for any historical entry when auditing or reporting. Pass the rate as a parameter when posting the entry.

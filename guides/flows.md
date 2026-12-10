<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Funds Flows

A flow describes the parties around your ledger and how funds move between them.
The dashboard shows it in the Flow tab of the Schema Designer. It is experimental.
The tab appears when `flow.entities` is not empty. The dashboard cannot edit a flow, so you edit the JSON.

A flow has two parts:

- The top-level `flow` key lists the entities: the ledger owner, senders and receivers.
- Each scenario event can carry a `flowTransition` that moves funds between those entities.

`verify_schema` does not check a flow. The Flow tab lists flow errors, and a person sees them there.

## Define the entities

The `flow` object has `entities` and `ledgerEntity`.

- `ledgerEntity` is the key of the entity that owns the chart of accounts, such as your platform.
- Every other entity sets `relationship` to `sender` or `receiver`. Senders show on the left and receivers on the right.
- `accounts` lists account paths whose balances the entity shows. A path must exist in `chartOfAccounts`.
- `identityParameter` names the scenario parameter that identifies one instance, such as `customer_id` for Alice. The parameter must appear in an account path of the entity.

Each side holds at most 5 entities. Entity keys are unique. Put an instance value, such as `:{{customer_id}}`, only on template accounts.

## Add steps to a scenario

A `flowTransition` has a `steps` array. Each step uses `type: "transfer"`.
`from` and `to` each name an `entity` and can name an `account`.
A transfer moves funds between entities or between named accounts within the ledger entity.

Every transfer must include the ledger entity. Its endpoints must differ.
Within one entity, both endpoints must name different accounts.
An `amount` is a nonnegative integer in minor units or a single parameter, such as `"{{amount}}"`.
The event parameters fill the parameter. Arithmetic expressions are not supported in flow amounts.
`currency` takes a `code`, and a `CUSTOM` code needs a `customCurrencyId`.

### Allocate funds within an entity

Receive funds into a named account, such as `collected`.
Then add multiple transfers to the same event's `steps` array, one for each allocation.
Keep `from.entity` and `to.entity` equal to the ledger entity.
Use `from.account: "collected"` and a different `to.account` for each destination, such as `seller` and `fees`.
Each transfer moves its own amount; together they allocate the collected funds without changing the entity's total.
Later payouts use the matching `from.account`.

These account names label balances in the flow. They are separate from the chart paths in `flow.entities[].accounts`.
Use consistent names across events. The flow tracks their balances in scenario order.

### Describe each event

Add a short, concise `description` to every scenario event, including events with no funds movement.
Use one brief sentence that explains the business action, such as "Collect the premium" or "Allocate seller funds and fees".
The Flow tab displays the event's `description`; place it beside `flowTransition`, not inside it or its steps.
Keep the scene `name` short too.

An event that only records an amount owed does not need a `flowTransition`.
Describe that action, and add transfers when funds move or are allocated between named accounts.

## Add or edit a flow

1. Call `select_project`, then `export_schema` with `source: "draft"`.
2. Add or change the `flow` object. Every account path must exist in `chartOfAccounts`.
3. Add a concise `description` to every event. Add transfers for funds movements and account allocations, using event parameters.
4. Send the whole document to `save_schema_draft`.
5. Open the Flow tab in the dashboard and step through the scenario. Read the diagnostics above the diagram.
6. Fix errors in the JSON and save again.

Saving keeps `flow` and every `flowTransition`.
A save drops a scenario event whose entry type does not exist in the Schema, together with its `flowTransition`.

## Example

This marketplace Schema has a customer, the platform and a seller. The scenario has 3 events:

1. The customer pays $100 to the platform.
2. The platform allocates $90 to the seller account and $10 to the fees account, using two transfers.
3. The platform pays the seller $90.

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
    "ledgerEntity": "platform",
    "entities": [
      {
        "key": "customer",
        "name": "Customer",
        "relationship": "sender",
        "identityParameter": "customer_id",
        "accounts": [
          {
            "path": "liabilities/customers:{{customer_id}}"
          }
        ]
      },
      {
        "key": "platform",
        "name": "Marketplace",
        "accounts": [
          {
            "path": "assets/bank"
          },
          {
            "path": "income/fees"
          }
        ]
      },
      {
        "key": "seller",
        "name": "Seller",
        "relationship": "receiver",
        "identityParameter": "seller_id",
        "accounts": [
          {
            "path": "liabilities/sellers:{{seller_id}}"
          }
        ]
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
      "name": "Order paid and seller paid out",
      "events": [
        {
          "eventType": "entry",
          "description": "Collect $100 from the customer",
          "entry": {
            "type": "order_paid",
            "typeVersion": 1,
            "parameters": {
              "customer_id": "alice",
              "amount": "10000"
            }
          },
          "flowTransition": {
            "steps": [
              {
                "type": "transfer",
                "from": {
                  "entity": "customer"
                },
                "to": {
                  "entity": "platform",
                  "account": "collected"
                },
                "amount": "{{amount}}",
                "currency": {
                  "code": "USD"
                }
              }
            ]
          }
        },
        {
          "eventType": "entry",
          "description": "Allocate $90 to the seller and $10 to fees",
          "entry": {
            "type": "order_allocated",
            "typeVersion": 1,
            "parameters": {
              "customer_id": "alice",
              "seller_id": "sam",
              "seller_amount": "9000",
              "fee": "1000"
            }
          },
          "flowTransition": {
            "steps": [
              {
                "type": "transfer",
                "from": {
                  "entity": "platform",
                  "account": "collected"
                },
                "to": {
                  "entity": "platform",
                  "account": "seller"
                },
                "amount": "{{seller_amount}}",
                "currency": {
                  "code": "USD"
                }
              },
              {
                "type": "transfer",
                "from": {
                  "entity": "platform",
                  "account": "collected"
                },
                "to": {
                  "entity": "platform",
                  "account": "fees"
                },
                "amount": "{{fee}}",
                "currency": {
                  "code": "USD"
                }
              }
            ]
          }
        },
        {
          "eventType": "entry",
          "description": "Pay the seller $90",
          "entry": {
            "type": "seller_paid",
            "typeVersion": 1,
            "parameters": {
              "seller_id": "sam",
              "amount": "9000"
            }
          },
          "flowTransition": {
            "steps": [
              {
                "type": "transfer",
                "from": {
                  "entity": "platform",
                  "account": "seller"
                },
                "to": {
                  "entity": "seller"
                },
                "amount": "{{amount}}",
                "currency": {
                  "code": "USD"
                }
              }
            ]
          }
        }
      ]
    }
  ]
}
```

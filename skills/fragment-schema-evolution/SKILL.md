---
name: fragment-schema-evolution
description: "How to version entry types in Schema JSON, disable and archive accounts, and migrate historical data safely."
---

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Schema Evolution and Migrations

Schemas evolve as your product grows. Fragment supports this with entry type versioning, entity status management, and data migrations. Immutability and auditability stay intact.

## Entry Type Versioning

Entry types are identified by `type` plus `typeVersion`. When you modify an entry type (add tags, change lines), you create a new version. Old versions remain immutable and deployed.

card_purchase (v1): lines e-money-balance, pending-settlement, interchange. Tags company, clearing_file.
card_purchase (v2): same lines as v1. Tags company, clearing_file, ica (added).
card_purchase (v3): same lines as v1. Tags company, clearing_file, ica, market, transfer_owner (more tags).

All three versions coexist in the Schema. When posting, specify `typeVersion` to select which version to use. It defaults to 1.

Each version is one object in `ledgerEntries.types` with the same `type` and its own `typeVersion`.
Keep every earlier version in the JSON, and copy its fields into the new version.
Number versions without gaps: 1, 2, 3.

```json entry
{
  "type": "card_purchase",
  "typeVersion": 1,
  "tags": [
    { "key": "company", "value": "{{company_id}}" },
    { "key": "clearing_file", "value": "{{clearing_file}}" }
  ],
  "lines": [
    {
      "key": "balance",
      "account": { "path": "liabilities/e-money-balance:{{company_id}}" },
      "amount": "-{{gross_amount}}"
    },
    {
      "key": "pending",
      "account": { "path": "liabilities/pending-settlement" },
      "amount": "{{gross_amount}} - {{interchange}}"
    },
    {
      "key": "interchange",
      "account": { "path": "income/interchange" },
      "amount": "{{interchange}}"
    }
  ]
}
```

Version 2 has the same `lines` and one more tag:

```json entry
{
  "type": "card_purchase",
  "typeVersion": 2,
  "tags": [
    { "key": "company", "value": "{{company_id}}" },
    { "key": "clearing_file", "value": "{{clearing_file}}" },
    { "key": "ica", "value": "{{ica}}" }
  ],
  "lines": [
    {
      "key": "balance",
      "account": { "path": "liabilities/e-money-balance:{{company_id}}" },
      "amount": "-{{gross_amount}}"
    },
    {
      "key": "pending",
      "account": { "path": "liabilities/pending-settlement" },
      "amount": "{{gross_amount}} - {{interchange}}"
    },
    {
      "key": "interchange",
      "account": { "path": "income/interchange" },
      "amount": "{{interchange}}"
    }
  ]
}
```

The accounts for both versions:

```json account
{
  "key": "liabilities",
  "type": "liability",
  "children": [
    { "key": "e-money-balance", "template": true },
    { "key": "pending-settlement" }
  ]
}
```

```json account
{
  "key": "income",
  "type": "income",
  "children": [{ "key": "interchange" }]
}
```

### Change a deployed version

`deploy_project` rejects a change to a version that is already deployed. Fix it in 3 steps:

1. Call `export_schema` with `source: "deployed"` and find the type version.
2. Copy that version into the draft JSON unchanged, replacing your edited copy.
3. Add the change as a new version of the type, then save the draft and deploy.

The same rule applies to a Payment type version. Compare each line `key`, the line order and every `description` with the deployed definition.

### When to Create a New Version

Create a new version when you need to:

- Add or change tags (for more granular querying)
- Modify line amounts or add new lines
- Change the description

Do not create a new version for:

- Fixing a typo in a description of a version that is not deployed
- Internal refactoring that does not change behavior

### Designing for Future Versions

Start with minimal tags. Add them in new versions as your querying needs evolve. In practice, a `card_purchase` entry type might go from 2 tags (v1: company, clearing_file) to 5 tags (v3: adding ica, market, transfer_owner) as the business's querying needs grow.

## Entity Status Lifecycle

Both accounts and entry type versions follow the same lifecycle. Set it in the `status` field:

active, then disabled, then archived

### Active (default)

Normal operation. Entries can be posted, and balances can be queried.

### Disabled

Prevents new entries from being posted to or with this entity. Existing entries and balances remain unchanged and queryable. Use this when:

- You are rolling out a new version and want to stop postings with the old one.
- An account is being phased out but data needs to remain accessible.
- You need a 45-second cooling period before archiving.

### Archived

Triggers a data migration process. Fragment creates a DataMigration object that tracks all entries posted with the archived entity. You can then query and migrate these entries to new versions.

Archiving requires the entity to be disabled for at least 45 seconds first.

## Disabling Accounts

Disable an account when it is no longer needed for new transactions. Set `"status": "disabled"` on the account, then deploy.
After 45 seconds, set `"status": "archived"` and deploy again:

```json snippet
{ "key": "cash", "status": "disabled" }
```

When disabled:

- Posting entries to this account returns a BadRequestError.
- All entry types posting to it must also be disabled.
- Existing balances and entries remain queryable.
- You can re-enable or archive the account later.

## Migrating Historical Data

When you archive an entity, Fragment creates a DataMigration with all affected entries. The migration process:

1. Disable the old entry type version or account.
2. Wait 45 seconds, then archive it.
3. Query the DataMigration for entries to migrate.
4. Call `migrateLedgerEntry` for each entry. It reverses the old entry and reposts it with the new version.

### Offline vs Online Migrations

Offline migrations are simpler. The account balance is temporarily inaccurate during migration. Use them when you can tolerate a brief window of stale balances.

Online migrations keep the balance accurate throughout. They require a dual-write phase:

1. Create new entry type versions that post to both old and new accounts, with a control account to balance.
2. Switch your code to the dual-write versions.
3. Migrate old entries to the dual-write version, so both accounts match.
4. Switch to final versions that only post to the new account.
5. Archive the old account and dual-write versions.

## Practical Example: Renaming an Account

To rename `assets/cash` to `assets/operating`, edit the JSON in these steps:

1. Add the `assets/operating` account.
2. Add `user_deposit` version 2, which posts to `assets/operating`.
3. Set `"status": "disabled"` on `user_deposit` version 1 and on `assets/cash`. Deploy.
4. Update your code to use version 2.
5. Set `"status": "archived"` on version 1 and on `assets/cash`, after 45 seconds disabled. Deploy.
6. Migrate entries from version 1 to version 2 with the Fragment API (`migrateLedgerEntry`).

This is the Schema after step 3:

```json account
{
  "key": "assets",
  "type": "asset",
  "children": [{ "key": "cash", "status": "disabled" }, { "key": "operating" }]
}
```

```json account
{
  "key": "liabilities",
  "type": "liability",
  "children": [{ "key": "users", "template": true }]
}
```

```json entry
{
  "type": "user_deposit",
  "typeVersion": 1,
  "status": "disabled",
  "lines": [
    {
      "key": "cash",
      "account": { "path": "assets/cash" },
      "amount": "{{amount}}"
    },
    {
      "key": "user",
      "account": { "path": "liabilities/users:{{user_id}}" },
      "amount": "{{amount}}"
    }
  ]
}
```

```json entry
{
  "type": "user_deposit",
  "typeVersion": 2,
  "lines": [
    {
      "key": "cash",
      "account": { "path": "assets/operating" },
      "amount": "{{amount}}"
    },
    {
      "key": "user",
      "account": { "path": "liabilities/users:{{user_id}}" },
      "amount": "{{amount}}"
    }
  ]
}
```

<!-- Generated from libs/designer-mcp-protocol/guides/. -->

# Schema Evolution and Migrations

Schemas evolve as your product grows. Fragment supports this with entry type versioning, entity status management, and data migrations — all while maintaining immutability and auditability.

## Entry Type Versioning

Entry types are identified by type + typeVersion. When you modify an entry type (add tags, change lines, etc.), you create a new version. Old versions remain immutable and deployed.

card_purchase (v1):
lines: [e-money-balance, pending-settlement, interchange, fx-fees, atm-fees]
tags: [company, clearing_file]

card_purchase (v2):
lines: [same as v1]
tags: [company, clearing_file, ica] ← added ICA tag

card_purchase (v3):
lines: [same as v1]
tags: [company, clearing_file, ica, market, transfer_owner] ← more tags

All three versions coexist in the schema. When posting, specify typeVersion to select which version to use (defaults to 1 if not specified).

Use add_entry_type_version to create a new version. Omit fields to inherit from the previous version:
add_entry_type_version(entryTypeId, tags: [{ key: "company", value: "{{company_id}}" }, { key: "ica", value: "{{ica}}" }])

### When to Create a New Version

Create a new version when you need to:

- Add or change tags (for more granular querying)
- Modify line amounts or add new lines
- Change the description

Do NOT create a new version for:

- Fixing a typo in a description (use the same version)
- Internal refactoring that doesn't change behavior

### Designing for Future Versions

Start with minimal tags. Add them in new versions as your querying needs evolve. In practice, a card_purchase entry type might go from 2 tags (v1: company, clearing_file) to 5 tags (v3: adding ica, market, transfer_owner) as the business's querying needs grow.

## Entity Status Lifecycle

Both accounts and entry type versions follow the same lifecycle:

active → disabled → archived

### Active (default)

Normal operation. Entries can be posted, balances queried.

### Disabled

Prevents new entries from being posted to/with this entity. Existing entries and balances remain unchanged and queryable. Use this when:

- You're rolling out a new version and want to stop postings with the old one
- An account is being phased out but data needs to remain accessible
- You need a 45-second cooling period before archiving

### Archived

Triggers a data migration process. Fragment creates a DataMigration object that tracks all entries posted with the archived entity. You can then query and migrate these entries to new versions.

Archiving requires the entity to be disabled for at least 45 seconds first.

## Disabling Accounts

Disable an account when it's no longer needed for new transactions. Use set_account_status:

set_account_status(accountId, "disabled")
set_account_status(accountId, "archived") // after 45s disabled

When disabled:

- Posting entries to this account returns a BadRequestError
- All entry types posting to it must also be disabled
- Existing balances and entries remain queryable
- Can be re-enabled or archived later

## Migrating Historical Data

When you archive an entity, Fragment creates a DataMigration with all affected entries. The migration process:

1. Disable the old entry type version / account
2. Wait 45 seconds, then archive it
3. Query the DataMigration for entries to migrate
4. Call migrateLedgerEntry for each entry (reverses the old entry and reposts with the new version)

### Offline vs Online Migrations

Offline: Simpler. Account balance is temporarily inaccurate during migration. Suitable when you can tolerate a brief window of stale balances.

Online: Balance stays accurate throughout. Requires a dual-write phase:

1. Create new entry type versions that post to BOTH old and new accounts (with a control account to balance)
2. Switch your code to the dual-write versions
3. Migrate old entries to the dual-write version (now both accounts match)
4. Switch to final versions that only post to the new account
5. Archive the old account and dual-write versions

## Practical Example: Renaming an Account

To rename assets/cash to assets/operating using the designer tools:

1. add_account — Create assets/operating (new account)
2. add_entry_type_version — Create user_deposit v2 posting to assets/operating
3. set_account_status — Disable the old entry type version (once deployed)
4. Update your code to use v2
5. set_account_status — Archive v1 and assets/cash (after 45s disabled)
6. Migrate entries from v1 to v2 using the Fragment API (migrateLedgerEntry)

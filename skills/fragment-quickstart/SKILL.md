---
name: fragment-quickstart
description: Use when a user wants to try Fragment or start a new integration. Build a payment schema for card collections, refunds, chargebacks, and ACH payouts. Simulate its scenarios with the Fragment CLI and connect one flow to the user's application.
---

# Fragment quickstart for coding agents

Help the user follow a payment from their customer to their business and on to the payout recipient.
Create a Fragment schema with named scenarios that show who pays whom and how the ledger balances change.
Show one balance in the user's app or on a standalone checkout page.
Start with CLI installation and account setup so the user has working tools before choosing an integration goal.
Then understand their company and project.
Use the user's laptop and hosted Fragment services. No MCP connection or local dashboard is required.

## Work in small steps with the user

Start with one representative purchase. Model collection, refund, chargeback, and payout paths for that purchase.
Choose one observable balance outcome for the first application change. Keep unrelated funds flows in a short “Later” list.

Stages 2 through 5 contain required checkpoints. At each checkpoint, show the work, ask the stated question, and stop.
End the turn and wait for the user's response before starting the next phase.
An invitation to correct the work while you continue is not a checkpoint.
Starting the quickstart does not approve every later stage. Diagram approval does not approve schema publication or application changes.
Use an answer already given for that specific checkpoint; do not ask the same question twice.
After a correction, replace the superseded facts in the diagram, amounts, and expected balances.
Show the revised work and ask for agreement again. A correction does not approve the next phase.

Each review question resolves a business decision about scope, accounting, or implementation.
Build the reply around that decision:

1. Show the result, including the diagram or CLI output required for that review.
2. Explain what the result means for the user's product and identify any assumptions to confirm.
3. Ask one direct decision question, then end the turn and wait.

For a flow review, show the diagram and follow it with a check-in such as:

> The customer pays the marketplace. A refund sends money back to the customer, and a payout sends earnings to the seller.
> Does this match how money moves in your business?

Before sending a review reply, remove commentary about why an instruction requires you to pause.
Do not quote or link this quickstart, name stage numbers, or cite checkpoint rules to justify waiting.
Follow the pause rule by ending the turn after the question. Keep the explanation focused on the user's decision.
Links to the user's schema or other reviewed artifacts are useful when they help assess the result.
End each review response with the user's decision question. Place status summaries and limitations before that question.
Describe only the work authorized for the current phase when announcing your next action.

| Checkpoint     | Show the user                                                                     | Wait for                                                                                      |
| -------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| End of stage 2 | Company and project summary                                                       | Confirmation or corrections to the context                                                    |
| End of stage 3 | Payment diagram with the payer, business, and payout recipient                    | Agreement on the participants and payment paths                                               |
| End of stage 4 | Example amounts, expected balances for each path, and one application outcome     | Approval to model these scenarios locally                                                     |
| End of stage 5 | Account tree, Payment Types, scenario flows and balances, and proposed app change | A choice to keep drafting or approval to publish, create a ledger, and change the application |

Keep progress visible between checkpoints. Explain what you are about to inspect, model, or verify before running tools.
After tool runs, show their relevant results in your response and explain what they establish.
Tool activity and saved files do not substitute for showing results in the conversation.
During longer work, send brief progress updates describing what you learned and what remains.
When answering clarifying questions, link to the relevant public Fragment documentation that supports the explanation.
When public documentation informs a decision, include a direct link while explaining that decision.
Link to the specific page or section. Local reference copies do not replace public links in user-facing explanations.

## What to expect

Before starting setup, show the user this brief introduction:

> We'll set up the Fragment CLI and your account, then model a customer payment, a refund, a chargeback, and a payout. Once you approve the model, we'll publish the schema, make a sandbox payment, and check the balance. We can use your app or build a small React checkout page for you.

## 1. Set up the CLI and Fragment account

Goal: leave the user with an installed CLI, a Fragment account and ledger workspace, and verified API credentials.
Complete this stage before company discovery or application changes.
Use a workspace in `us-west-2` to publish and test the payment schema. Only workspaces in that region have payments enabled.
When someone signs up for the first time with no existing workspace, Fragment creates a sandbox there with a name ending in `-workspace`, such as `acme-workspace`.

Run the setup commands yourself through your terminal tool, including installation, credential checks, and browser login.
The user handles browser sign-in, account creation, and authorization approval.
Do not hand terminal commands back to the user when you can execute them.
If a command needs tool approval or additional execution permissions, request those through the environment's normal approval mechanism.
Ask the user to run a command only when execution is unavailable or remains blocked; explain the specific limitation.

Locate the CLI with `fragment version` and inspect `fragment login --help`.
If it is missing, install it:

```bash
curl -fsSL https://fragment.dev/install.sh | sh
```

Follow the installer's output for prerequisites and the executable path.

Update an outdated published CLI with `fragment update`.
Keep an explicitly supplied development CLI and environment instead of replacing them.
Run `fragment login --test` to check whether this computer already has a working CLI connection. If it does, check the region in the saved API URL without printing the credential file.
Use that connection if it belongs to the user's intended `us-west-2` sandbox. Otherwise, start browser login and use the user's sandbox in that region.

```bash
fragment login --browser
```

If the localhost callback fails with `EPERM` or `EACCES`, request permission to bind the loopback listener and retry.
Use the terminal tool's supported escalation mode when required.
After permissions are granted, rerun the failed `fragment login --browser` command with the same workspace option, if supplied.
Complete browser authorization before running `fragment login --test` to verify the saved credentials.
Passing credential verification does not replace unfinished browser login or a requested workspace change.
If the environment cannot grant those permissions, explain that limitation before asking the user to run login locally.

Start browser login in a persistent terminal session. Show the browser link and keep the process running during sign-in.
Poll or resume that session to receive the callback and finish login after the user approves in the browser.
Do not stop the login process while waiting or ask the user to start a second copy.
During browser login, select the existing sandbox if prompted. If signup just created a workspace, continue with it.
After the user approves access, browser login creates an API client for that workspace and saves the connection on this computer.
The dashboard discovers the regional authorization service after workspace selection.
Do not pass `--workspace` for a new user. For a known workspace, pass `--workspace <workspace-id>`.
The browser and CLI must run on the same machine for the callback to work.
If login expires, rerun browser login for the same workspace.

The CLI saves credentials in `${FRAGMENT_PATH:-$HOME/.fragment}/auth.json`.
Read credentials from application code or the project's secret configuration; never print them in agent output.
Do not ask the user to copy credentials or create an API client manually.
Keep credentials server-side and out of source control.

After browser login, run `fragment login --test` to verify the saved credentials.
Do not report setup as complete until this check succeeds.

Continue directly to company and project discovery once the connection check succeeds.

## 2. Understand the company and project

Goal: establish shared context for choosing the first funds flow to track.

Start with these questions together:

> Can you share your company website and any documents you'd like me to use?
> Is there an app you'd like to integrate, or would you like me to build a small React checkout page?

The website and documents are optional. Continue with the information the user provides.
Read the supplied sources to understand the product, its customers, and how money moves through their business.
Treat inferred funds-flow behavior as an assumption until the user confirms it.

If the user selects an existing repository, inspect its instructions and relevant code before asking technical questions.
Look for:

- The README, language, framework, package manager, and test commands.
- Frontend pages and backend routes or jobs that handle payments.
- Existing payment integrations and order, invoice, or customer models.
- Configuration conventions and relevant tests, without printing secrets.

For an existing app, reuse the project's language and conventions. Check whether its frontend meets the [Payment Elements React requirements](https://fragment.dev/docs/call-the-api#embed-ui).
Wait to build the checkout until the user approves implementation in stage 5.

Run the installer from the project root unless this project already has `fragment-quickstart` for your coding agent.
For a new project, run it when you create the directory. If prompted, select your current coding agent and project scope.

```bash
npx skills add fragment-dev/skills --skill fragment-quickstart
```

Finish this stage with a short summary of:

- What the company does and who pays for its product or service.
- Whether this is an existing or new project, including the stack and relevant application components.
- Existing payment functionality and candidate integration points, when a repository is available.
- Assumptions and missing context that affect the payment flow.

Do not install project dependencies or change application code during context gathering.
Checkpoint: ask “Does this match your company and project?” End the turn and wait for confirmation or corrections.
Use the confirmed context to guide later questions and implementation choices.

## 3. Propose the first funds flow

Goal: agree on who pays the business, who receives payouts, and what happens when a payment is refunded or disputed.

Use the gathered context to propose a likely first funds flow in the user's business terms.
If the context does not establish a flow, ask:

> What's the first funds flow you'd like Fragment to help track?

Trace one card payment through settlement and an ACH payout.
Show a refund and a chargeback as alternative paths after settlement.
Use the user's names for the parties. Identify who executes each movement and which asset account holds the cash.
If Fragment Payments handles all the money movement in this flow, list only the Fragment Payment Account in `flow.cashAccounts`.
If the business also tracks cash held at a bank or another processor, include those cash accounts too.
Local scenarios simulate these movements.

If the app already uses Stripe or another payment provider, propose a separate sandbox checkout in the same app so the user can try Fragment Payments alongside their existing checkout.
Replace the existing checkout only if the user explicitly asks to migrate it to Fragment.

After their response, ask one focused follow-up only when the answer changes the integration approach.
For example:

> When should the seller be able to withdraw their earnings?

These are conversation examples, not a questionnaire. Ask at most two focused questions per turn.
Do not ask the user to repeat facts available in the website, documents, or repository.
Defer questions about other funds flows until they affect the chosen goal.

Include a diagram whenever you propose or revise a flow.
Show the participants and the direction of money movement. Label known amounts, fees, and currencies when relevant.
Label assumptions and unknown steps. Distinguish money movement from application requests and ledger updates.
Use plain-text diagrams in fenced `text` blocks within Markdown. Do not use Mermaid.
Use labeled boxes and arrows. Keep diagrams compact enough to read in a narrow terminal.
Keep node and arrow labels short. Explain details below the diagram instead of inside labels.
Split large flows into separate payment, availability, and payout diagrams when needed.
Use a vertical layout when a horizontal diagram would be too wide.
Update the diagram when the user clarifies the flow.

For example, a booking marketplace could show these paths across its scenarios.

```text
[Customer]    -- card payment --------> [Marketplace]
[Marketplace] -- refund or chargeback -> [Customer]
[Marketplace] -- ACH payout ----------> [Provider]
```

Adapt the diagram to the user's business. Do not add fees, transfers, or settlement timing without supporting context.
Below the diagram, explain which ledger entries record the events and which balances the user can inspect.
Finish this stage with the business event to support and any unresolved assumption that blocks it.
Checkpoint: show the proposed diagram and ask “Does this match who pays you, who receives payouts, and who gets money back?”
End the turn and wait. Do not create schema files yet.

## 4. Agree on the first integration goal

Agree on one sandbox card payment through [Fragment Checkout](https://fragment.dev/docs/make-payments#embed-checkout).
For a prototype, agree on a new page such as `/sandbox/checkout`. For a requested migration, agree on which existing checkout to update.
If the user has no app or its frontend cannot mount Payment Elements, propose a small standalone React checkout page in TypeScript.
Agree on the backend route that will create the Payment and which balance the user will see after the payment settles.

Agree on example amounts and expected balances for each scenario.
Include fees, how much of the purchase remains refundable, and how much the recipient receives.
Plan to verify the Payment ID, its `settled` status, and the resulting balance during implementation.

Describe the milestone in one or two sentences. For a booking application, it could be:

> A customer can pay for a test booking through Fragment Checkout.
> Once the sandbox Payment settles, the app shows how much the business owes the provider.

Resolve business assumptions that affect the milestone, and invite the user to correct the proposed goal.
Keep the updated flow diagram visible when explaining these choices.
Checkpoint: ask “Should I model these payment scenarios locally using these amounts and expected balances?” End the turn and wait.
Approval here covers the local schema, Flow, and simulations. Publication and application changes follow the stage 5 review.

## 5. Model and simulate the funds flow

Build the local schema and its scenarios together. Use the parties, amounts, and expected balances agreed in stage 4.
If starting here, confirm those details first. Keep application changes for the integration stage.

### Reference guides

The [guide index](https://fragment.dev/skills/mcp-guides.md) lists the available ledger-design references.
Each guide has its own Markdown file. Read only the topics relevant to the user's funds flow.
These guides include MCP tool examples; apply their accounting concepts using this quickstart's CLI workflow.

- [Ledger fundamentals](https://fragment.dev/skills/mcp-guides/basics.md): Account types, template paths, entries, balancing, and amount expressions.
- [Design methodology](https://fragment.dev/skills/mcp-guides/design-methodology.md): Model one funds flow and test expected balances with scenarios.
- [Ledger design principles](https://fragment.dev/skills/mcp-guides/patterns.md): An overview of custody, obligations, balance states, and links to detailed design guides.
- [Example schemas](https://fragment.dev/skills/mcp-guides/example-schemas.md): Choose a starting schema from the template library.
- [Consistency](https://fragment.dev/skills/mcp-guides/consistency.md): Strong and eventual consistency for balances, lines, and conditions.
- [Multi-currency](https://fragment.dev/skills/mcp-guides/multi-currency.md): Multiple currencies, custom assets, foreign exchange, and balancing per currency.
- [Schema evolution](https://fragment.dev/skills/mcp-guides/schema-evolution.md): Version entry types, manage account lifecycles, and migrate historical data.
- [Reconciliation](https://fragment.dev/skills/mcp-guides/reconciliation.md): Link external financial accounts and reconcile transactions.
- [Card issuing](https://fragment.dev/skills/mcp-guides/card-issuing.md): Authorization holds, captures, settlement, and returns.
- [Invoicing](https://fragment.dev/skills/mcp-guides/invoicing.md): Receivables, invoice aging, merchant advances, and write-offs.
- [Revenue recognition](https://fragment.dev/skills/mcp-guides/revenue-recognition.md): Pending and earned revenue, with periodic revenue sweeps.
- [CLI manual](https://fragment.dev/api-reference/ledger-cli-commands): Installation, authentication, and command options.

### Define the Payment Types

For a new schema, download the [Delivery Service payments schema](https://fragment.dev/schemas/delivery-service.json) to the project's chosen file, such as `./fragment.jsonc`.
Its `order_payment` Payment Type collects a card payment. The `allocate_order` entry splits the proceeds, and ACH payouts pay the merchant, driver, and tax authority.
Try the starter's complete order before adapting it to the user's business.

```bash
fragment simulate-scenario --path ./fragment.jsonc --scenario "Deliver an order" --step 9
```

Set the new file's `key` to the project's schema key. Adapt the starter's accounts, Payment Types, Flow, and scenarios to the agreed payment model.
If the user already has a schema, edit it in place and use the starter as a reference.
For new Payment Types in this example, set `payment.amount` to `"{{amount}}"` and pass `amount` in the parameters for both scenarios and `createPayment`.

1. In `chartOfAccounts.accounts`, set `payment.enabled` to `true` on one strongly consistent, single-currency USD asset account. Use an active leaf account outside any account template. Add accounts for the obligations and fees the user wants to track.
2. In `payments.types`, define a card pay-in with `payment.direction` set to `"payin"` and `payment.rails` set to `["card"]`. In `accounting`, define `settled` and the refund pair `refund_initiated` and `refund_failed`. Add `chargeback_settled`, `chargeback_countered`, and `chargeback_reversed` for disputes. The examples below track pending payments, so define `initiated` and its reversal, `failed`, together. [Card Payment Type and posting lines](https://fragment.dev/docs/make-payments#payment-type)
3. Define a separate ACH Payment Type with `payment.direction` set to `"payout"` and `payment.rails` set to `["ach"]`. Configure `initiated`, `failed`, and `returned`. Add `settled` when settlement changes a balance. [Payout Payment Type and posting lines](https://fragment.dev/docs/make-payments#send-a-payout)
4. For both Payment Types, keep the documented system lines on the Payment Account. Balance each entry against the user's accounts. Use `ledgerEntries.types` for internal allocations and transfers executed by an external provider.

### Create scenarios with Flow

The top-level `flow` alongside `scenes` defines the diagram shared by all scenarios. Adapt its cash accounts and entities to the user's flow.
Use the exact asset account paths where cash moves. In this marketplace example, cash enters the Payment Account at settlement.
Give each external party a unique key, a display name, and a `sender` or `receiver` relationship. [Funds Flows](https://fragment.dev/skills/mcp-guides/flows.md)

```json
{
  "flow": {
    "cashAccounts": [{ "path": "assets/cash/payments" }],
    "entities": [
      { "key": "customer", "name": "Customer", "relationship": "sender" },
      { "key": "seller", "name": "Seller", "relationship": "receiver" }
    ]
  }
}
```

Give each scenario in `scenes` a unique name and its own funding steps. Every scenario starts at zero.
Declare each payment once in `scenes[].payments` with its `ik`, `type`, and `parameters`. Use distinct payment keys and express amounts as integer minor units in strings.
Set `entity` on the payment declaration to the payer's or recipient's key. Its lifecycle events inherit the counterparty. [Payment Scenarios](https://fragment.dev/skills/mcp-guides/payment-scenarios.md)

Write `scenes[].events` in execution order. Give every event a plain-language `description`.
A lifecycle event uses `eventType: "payment"` and a `payment` object with the declared `ik` and `event`.
For `eventType: "entry"`, supply an `entry` object. Set `entity` on that event only when cash moves externally.

- `Collect and pay out`. Initiate and settle a card payment, then allocate the seller's share with an entry event. Initiate and settle a separate ACH payout to the seller. Fund the full payout debit, including its fee.
- `Refund part of an order`. Initiate and settle a card payment with `ik: "order-1"`. Declare `refunds: [{ "ik": "refund-1", "amount": "3000" }]` on that payment. Keep the refund within both the unrefunded amount and the available cash.
- `Contest a chargeback`. Initiate and settle a fresh card payment. Declare `chargebacks: [{ "id": "case-1", "amount": "4000" }]` on it. Use the same `chargebackId` in `chargeback_settled`, `chargeback_countered`, and `chargeback_reversed` to show the case opening, the contest fee, and a win.

For a $100 pay-in with a $3.20 collection fee, settlement leaves $96.80 in the Payment Account.
This refund event returns $30 to the customer, leaving $66.80 in cash and $70 of the purchase unrefunded.

```json
{
  "eventType": "payment",
  "description": "Return $30 of the order to the customer.",
  "payment": {
    "ik": "order-1",
    "event": "refund_initiated",
    "refundIk": "refund-1"
  }
}
```

### Validate the schema and every scenario with the CLI

Run the commands against the user's local file, shown here as `./fragment.jsonc`. First check the schema and its Payment Type definitions.

```bash
fragment verify-schema --path ./fragment.jsonc --json
```

Require `success: true`. If validation fails, show the relevant error, correct the file, and rerun the command. Print the account tree and ordinary ledger entries for review.

```bash
fragment print-schema --path ./fragment.jsonc
```

Use `--account <account-name-or-path>` or `--entry <entry-name>` to focus on one account or ordinary entry. Show the printer's Markdown output. Review the Payment Types in the file and their posting lines in the simulation.

For every scenario, run `simulate-scenario` from step 1 through its last event. Use the exact scenario name from the file. For the sequences above, these commands show the final steps.

```bash
fragment simulate-scenario --path ./fragment.jsonc --scenario "Collect and pay out" --step 5
fragment simulate-scenario --path ./fragment.jsonc --scenario "Refund part of an order" --step 3
fragment simulate-scenario --path ./fragment.jsonc --scenario "Contest a chargeback" --step 5
```

Read the simulation output even when the command exits successfully. The CLI prints a code and reason under a rejected, blocked, or unevaluable step.
The designer's `verify_schema` reports these execution diagnostics in `scenarioErrors`. Require zero such errors in every ordinary scenario.
The `chargeback_lost` outcome is valid and posts zero additional lines.

Create a separately named negative scenario only when the goal is to demonstrate an invalid request.
State the expected step and code before running it. For example, request another $80 at step 4 after the $30 refund.
Expect only `payment_refund_amount_too_large` on that request and identical balances at steps 3 and 4.
Fix every unexpected diagnostic and rerun schema verification and the affected simulations.

Show the local file path and the CLI posting lines and balances for each meaningful step.
Match the simulated cash postings to `flow.cashAccounts` and each counterparty key to `flow.entities`.
Show the user who paid whom and compare the principal, fees, and balances with their expected amounts.

Describe the application changes you propose and identify the workspace where you will publish.
If the workspace is unverified, say so instead of inventing an identity or link.
Checkpoint: ask “Would you like to keep editing a shared draft, or publish this schema, create the ledger, and connect it to your application?”
When hosted execution is unavailable, describe the proposed next steps and ask for review of the results and next-step choice.
For example: “Do these balances look right, and would you like to plan publishing this model in your workspace?”
Keep this review question even when the current session can only model locally.
End the turn and wait for the user's choice. Continue to implementation once they approve publication and application changes.

### Keep editing a draft

If the user chooses a shared draft, run the file watcher in the selected workspace. Start it with the full schema file, even when only a scenario or the Flow needs editing.

```bash
fragment save-schema-draft --path ./fragment.jsonc --watch
```

The watcher saves the file to draft history immediately and after edits. Each save replaces the whole draft in the Schema Designer.
Edit the watched file and use `Ctrl+C` to stop the watcher. Rerun local validation and the affected scenarios before review.
When the user approves a new version, publish it with `fragment store-schema` in the next stage. [CLI file watcher](https://fragment.dev/api-reference/cli#save-schema-draft)

## 6. Implement and verify the agreed goal

Goal: create a working hosted schema and ledger, then connect transactions and balances to the user's project.
Begin only after the stage 5 publication and implementation checkpoint is approved.

Follow the [CLI reference](https://fragment.dev/api-reference/ledger-cli-commands) and [Ledger SDKs](https://fragment.dev/api-reference/ledger-sdks).
Use the project's package manager, configuration conventions, and test commands.
For a new project, create the agreed application without overwriting existing files.

### Publish the schema and create the ledger

Use the reviewed file, including its `flow` and `scenes`, in the approved Payments-enabled sandbox workspace.
Store it with `fragment store-schema --path <schema-file>`.
Create the ledger with `fragment create-ledger --schema <schema-file> --name "<ledger-name>" --ik <stable-ledger-key>`.
Inspect command help before running commands and use stable idempotency keys when retrying resource creation.
Confirm the schema and ledger exist in the authorized workspace before reporting success.
Separate schema and ledger setup from application requests.

### Connect transactions and balances

Generate operations with `fragment gen-graphql --path <schema-file> --output <queries-file>`.
Follow the SDK documentation for the project's language to generate its client.
Call `createPayment` on the backend with the Payment Type from the reviewed schema. Pass the returned `Payment` to the checkout page.
On the page, render `Checkout` inside `PaymentElements` from `@fragment-dev/payment-elements`.
Fragment posts ledger entries as the Payment moves through its lifecycle.
Connect ordinary ledger entries, such as a seller allocation, to the relevant backend route or job.
Use stable provider or business identifiers for idempotency so retries do not duplicate accounting.
Amounts are integer minor units expressed as strings. Use the currency precision configured in the schema.
Read the agreed balance from Fragment on the backend and display it on the chosen screen after settlement.
Keep credentials on the server.

Exercise only the approved application flow.
Keep refunds, disputes, and payouts in simulation when the application milestone only needs a balance view.

### Verify the result

Run the project's relevant checks. Make a sandbox card payment through Fragment Checkout on the agreed page.
Verify the Fragment Payment ID, its `settled` status, and the balance shown to the user.
Use trusted test confirmations from another provider only for separate movements that provider handles.
For a standalone page, give the user the local start command and URL so they can repeat the payment.
Verify the posted entry identifiers and queried account balances against the simulated outcome.
Check intermediate balances when funds change ownership or availability.
Repeat the same event and verify idempotency prevents duplicate entries or balance changes.
Do not equate checkout confirmation with final settlement.

Report the schema and ledger created, changed files, how to exercise the feature, and entry identifiers actually observed.
Include the verified balances.
Explain which events are test inputs and which come from a connected external system.
If a step fails, report the failing operation without printing secrets or claiming the milestone is complete.

## 7. Choose the next accounting goal

Goal: extend the ledger integration based on the user's product needs.

Summarize what now works and update the flow diagram to show the implemented portion.
Recommend one useful next capability, such as exposing the refundable amount, tracking a disputed payment, or showing the recipient's payout.
Ask whether the user wants that next step or another funds flow.
Continue with one flow at a time.

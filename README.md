# Fragment skills

Agent skills for building ledger integrations with [Fragment](https://fragment.dev).

## Install

Run this in the project you want to integrate with Fragment:

```sh
npx skills add fragment-dev/skills
```

The installer lets you choose your coding agent. To list available skills:

```sh
npx skills add fragment-dev/skills --list
```

## Available skills

| Skill                                                              | Use it to                                                                                                                |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| [fragment-quickstart](.agents/skills/fragment-quickstart/SKILL.md) | Set up Fragment, model and simulate a funds flow, then integrate ledger entries and balance queries into an application. |

The quickstart links to [ledger-design guides](https://fragment.dev/skills/mcp-guides.md) covering account structure, balancing, reconciliation, currencies, and accounting patterns. Copies are available in [guides/](guides/README.md).

## Updates

Run `npx skills update` to update installed skills.

The source lives in Fragment's main repository under `fragment-dot-dev/public/skills/`. The `Sync Public Skills` workflow publishes changes merged into `dev` to this repository's `dev` branch. It overwrites the quickstart and `guides/`; make changes to those files in the source repository.

The design guides are generated from `libs/designer-mcp-protocol/guides/` with `yarn --cwd fragment-dot-dev gen-docs-markdown`. The quickstart is maintained directly in `fragment-dot-dev/public/skills/quickstart.md`.

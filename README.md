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

The quickstart links to [ledger-design guides](https://fragment.dev/skills/mcp-guides.md) covering account structure, balancing, reconciliation, currencies, and accounting patterns. You can also browse them in [this repository](guides/README.md).

## Updates

Run `npx skills update` to update installed skills.

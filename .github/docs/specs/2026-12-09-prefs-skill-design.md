# Spec: an Agent Skill for Prefs

Date: 2026-12-09. Status: approved in conversation, 2026-12-09.

## Why

YASB 3 users build their bars with AI coding agents, through amnweb's `yasb` skill (amnweb/yasb-skills). That skill
knows nothing of Prefs. An agent asked to make a widget's options changeable from the panel has to find DEVELOPERS.md
on its own, and has no guidance on the judgment calls: which way to take part, which settings are worth offering, and
how each should show in the panel.

## What it is

One skill, `yasb-prefs`, that covers only Prefs and defers to the `yasb` skill for everything else. Agents load every
skill whose description matches, so the two work side by side. Nothing in amnweb's skill changes, and nothing here
copies it, so it can't drift from it.

It agrees with the `yasb` skill's rules:

- **Rule 2, options in `component Settings`.** A widget keeps its options and defaults there. A valid value from Prefs
  wins over an option, and each entry's `default` is the option's value, so a user's wrapper that changes an option
  changes the default the panel shows. Tasks already works this way.
- **Rule 11, data in a `DataFolder`.** That is the `prefsSave()` way, for an addon that stores its own settings.

## What it teaches

1. **When it applies:** the user wants an addon's options changeable from a panel, names Prefs or `avodahrwx.prefs`, or
   their config folder has `widgets\avodahrwx.prefs`.
2. **Which way:** `prefsSave()` when the addon already stores its settings, otherwise `PrefsReader`. The hand-over is
   for existing code only. The `qmldir` line when the folder has one.
3. **Which settings to offer, sparingly.** The panel belongs to the whole config, so every entry competes with every
   other addon's. Start from none: most widgets need 0 to 3 entries, a theme up to about 8. Offer a setting only when
   someone who never opens QML would want to change it and would see the change; one entry per idea; leave the look
   to the theme. Not secrets, paths, free text, anything only a developer would touch, or anything that changes per
   monitor. The agent proposes its list to the user before writing it. (Added after the first draft, at the user's
   request: the panel must not fill up with every option of every widget.)
4. **How each shows:** buttons for up to four choices, a dropdown for more, swatches for colors, a switch for on and
   off, a slider with a sensible range, `step` and `unit`.
5. **A config:** a settings copy, the author's own entries first, `gather`.
6. **Checking the work:** compile with the `yasb` skill's `check.py`; read `yasb.log` for `Prefs:` and `PrefsReader:`
   lines; Apply; then Apply's result with Prefs off the bar.

## Files

```
.claude-plugin/marketplace.json            the marketplace, as amnweb/yasb-skills has it
.plugins/prefs/.claude-plugin/plugin.json  the plugin
.plugins/prefs/skills/yasb-prefs/
  SKILL.md
  assets/PrefsReader.qml                   copy of the repository's, kept identical by a test
  assets/Widget.qml                        a widget with Settings, PrefsReader and the resolve pattern
  assets/OwnSettings.qml                   copy of .tests/examples/Clock/Clock.qml, kept identical by a test
```

Folders whose names start with a dot are left out when someone installs Prefs from its GitHub link, and the
yasb-addons ZIP lists its files, so the skill never reaches a user's config folder. The examples test already
compiles every QML file in the repository, the skill's assets included.

## Install

In Claude Code:

```
/plugin marketplace add avodahrwx/yasb-addons-prefs
/plugin install prefs@yasb-addons-prefs
```

For other agents, copy `.plugins/prefs/skills/yasb-prefs` into the agent's skills folder, the same folders the
`yasb` skill's README lists. Other installers (Codex, Gemini CLI, `gh skill`, `npx skills`) are left out of the docs
until each is tried.

## Docs

- README: a short callout before the screenshot, pointing developers to DEVELOPERS.md and the skill. It replaces the
  line under the screenshot, which read as the image's caption.
- DEVELOPERS.md: a short section near the top, "Using an AI coding agent", with the install steps.

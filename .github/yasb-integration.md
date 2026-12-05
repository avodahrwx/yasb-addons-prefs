# Settings for YASB 3 addons: a proposal

This document is for YASB's maintainers and for anyone who writes or ships YASB 3 addons. It describes how the ideas
in Prefs could become part of YASB itself: one settings file per setup, a schema that describes each addon's
settings, and a settings panel that YASB builds from those schemas. It covers the problems this would solve, a
possible design, how existing widgets and addons would move to it, and the questions that remain open.

Prefs is the working prototype. Everything described as "Prefs does" below runs today; everything described as
"YASB would" is a proposal.

## Summary

YASB 3 keeps every widget option in QML. That makes widgets powerful to write, but it leaves users with one way to
change an option: copy QML into their config folder and edit it. Updates then work against those copies.

The proposal adds three pieces to YASB, each useful on its own:

1. **A settings store.** One JSON file per setup, outside the config folder, with a section for each addon. YASB
   reads it, applies it, and watches it for changes.
2. **A settings schema.** A JSON Schema file beside an addon's QML that names its settings, their types, defaults,
   ranges and choices, with labels for people.
3. **A settings panel.** A window or bar widget that YASB builds from the schemas of everything on the bars, like the
   Prefs panel.

## How settings work in YASB 3 today

These are the ways a user changes a setting today:

- **A built-in widget.** Its options live in a `component Settings` block in its QML. To change one, the user runs
  `yasbc addons install Clock`, which writes a copy of the Clock's options into the config folder, and edits that
  QML. When a YASB update ships a new version of the widget, YASB uses the built-in widget instead, shows an alert
  that the copy is out of date, and the user runs `yasbc addons update Clock` to bring the copy up to date. A copy
  made with `--full` can't be updated that way.
- **A theme.** The user writes a theme of their own that wraps the theme and sets its properties in QML.
- **An addon from yasb-addons.** The same as a built-in widget, through a settings copy, or by editing the addon's
  own files. An addon update replaces the addon's folder, so files saved in it are lost.
- **A whole config.** Installing a config addon replaces the whole config folder, after YASB saves the old one as a
  ZIP file. Settings the user made in QML inside it have to be carried over by hand.
- **Data an addon keeps for itself.** `FileStore` reads and writes files, but has no way to tell a widget that a
  file changed. Each addon that keeps settings in a file writes its own code to find, read, check and reload it.

YASB 2 had a description of every widget's options: `schema.json`, a JSON Schema built from YASB's pydantic models,
which editors used to check `config.yaml`. YASB 3 still checks `config.yaml` with those models, but widget options
moved into QML, and nothing describes them outside the widget's code any more.

## Problems this solves

| Today | With the proposal |
| --- | --- |
| Changing one option of a built-in widget means keeping a copy of QML, which goes out of date with YASB updates. | The option is one key in the settings file. Nothing is copied, so nothing goes out of date. |
| A theme's options are set in a wrapper theme in the config folder, which a config update replaces. | The settings file sits outside the config folder, so updates of addons and configs keep it. |
| Users learn a widget's options by reading QML comments. | The schema gives every option a label, a description, a range or a list of choices, which a panel, the Addons window or documentation can show. |
| A wrong value fails quietly, or as a QML error. | YASB checks each value against the schema and logs the addon, key and reason, then uses the default. |
| A hand edit to a settings file needs a reload, and FileStore can't announce one. | YASB watches the settings file and applies a changed section at once. |
| Every addon that keeps settings writes the same reading and checking code. | Addons declare a schema and receive their values. |
| Nothing outside a running bar knows what an addon can be configured with. | Tools read the schema: `check.py`, the yasb-addons review bot, editors, and a future configuration app. |

## The settings store

The store is the part Prefs already proves out:

- **One file per setup:** `%LOCALAPPDATA%\YASB\settings\SETUP_ID.json`, where `SETUP_ID` is the `id` in the config
  folder's `manifest.json`, or `config` when there is none. Keeping it outside the config folder is what lets addon
  and config updates replace their files freely.
- **A section per addon,** named after the addon's id, holding only the values that differ from the defaults:

  ```json
  {
    "john.ocean": { "accent": "blue" },
    "john.weather": { "units": "imperial" }
  }
  ```

  Sections keep addons apart, so two addons can use the same key names.
- **Safe writes.** A write goes to a temporary file that replaces the settings file, and nothing writes over a file
  that isn't one JSON object.

YASB would add what Prefs can't do from inside a widget:

- **Watching.** One file watcher on the settings file, driven by Windows' change events with no polling. When the
  file changes, YASB applies the sections that changed.
- **One reader.** YASB reads the file once and gives every addon its section, so no addon reads files for its
  settings.

## The settings schema

An addon describes its settings in `settings.schema.json` beside its QML. The format is JSON Schema, so editors and
validators already understand it, with a small `x-yasb` object for what only a settings panel needs:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "Weather",
  "type": "object",
  "properties": {
    "units": {
      "title": "Units",
      "type": "string",
      "enum": ["metric", "imperial"],
      "default": "metric",
      "x-yasb": { "labels": { "metric": "Celsius", "imperial": "Fahrenheit" } }
    },
    "updateInterval": {
      "title": "Update every",
      "description": "How often the forecast is fetched",
      "type": "integer",
      "minimum": 5,
      "maximum": 120,
      "multipleOf": 5,
      "default": 30,
      "x-yasb": { "unit": "min", "group": "Data" }
    }
  }
}
```

Each Prefs entry field has a place in the schema:

| Prefs entry | Schema |
| --- | --- |
| `key` | The property's name |
| `label` | `title` |
| `hint` | `description` |
| `default` | `default` |
| `type: "toggle"` | `"type": "boolean"` |
| `type: "number"` with `min`, `max`, `step` | `"type": "number"` or `"integer"` with `minimum`, `maximum`, `multipleOf` |
| `type: "choice"` with `choices` | `enum`, with labels in `x-yasb.labels` and colors in `x-yasb.colors` |
| `unit` | `x-yasb.unit` |
| `section` | `x-yasb.group` |
| `prefsTitle` | The schema's `title` |

A schema in a file has advantages over entries declared in QML, as Prefs has them today:

- Tools read it without running QML: `check.py` and the yasb-addons bot could check it when an addon is submitted,
  and the Addons window could show an addon's settings before it's installed.
- Editors can check a hand-edited settings file against it.
- YASB's built-in widgets can describe their existing `Settings` options without changing their code.

One thing Prefs does needs a decision: entries that change with other settings, such as accent swatches colored from
the theme's palette in use. A static file can't express that. See [Open questions](#open-questions).

## How values reach an addon

YASB would apply each section to the addon's settings, by name:

- **A widget with a `component Settings` block:** each key in its section sets the property of the same name on the
  widget's `settings` object. The property's QML type and the schema both check the value. Every built-in widget
  already keeps its options this way, so each one becomes configurable from the settings file once it has a schema,
  with no change to its QML.
- **A theme or layout:** each key sets the property of the same name on its root.
- **Anything else:** a small type in `import Yasb` gives direct access, for an addon whose settings don't map to
  properties:

  ```qml
  AddonSettings {
      id: stored

      addon: "john.weather"
      // stored.values holds the section; onValuesChanged runs when it changes
  }
  ```

YASB applies the values before a bar first appears, and again whenever the file changes. Prefs measured the timing
this needs on a real bar: it hands its values over right after the bar is built, and no frame of the bar showed the
defaults.

## The settings panel

With schemas and a store, YASB can build a settings panel for a setup on its own: the settings of the theme, the
layout and every widget on the bars, grouped by addon, with **Apply** and **Reset to defaults**. Prefs shows what
that panel can look like, and what it has to handle:

- The setup's author picks which settings come first, and in what order. Prefs does this with a list in a settings
  copy; YASB could read the same list from the config's `manifest.json` or `config.yaml`.
- Closing the panel with changes not applied asks whether to apply or discard them.
- A settings file that can't be read is never written over, and the panel says so.

The panel could open from YASB's tray menu, from the Addons window, or as a button on the bar. A bar widget like Prefs
would keep working on top of the same store and schemas, as one more way to open it.

## Compatibility and migration

The proposal adds to YASB without breaking what exists:

- **Built-in widgets** keep their `Settings` blocks. Adding a schema is enough. Settings copies made with
  `yasbc addons install` keep working; see the precedence question in [Open questions](#open-questions).
- **Addons without a schema** behave as they do today.
- **Addons written for Prefs** move over in small steps: their `settingsId` is their addon id, their `prefsItems`
  become a schema file, and their `userSettings` become properties that YASB sets. Prefs can check for YASB's store
  and, where it exists, leave reading and applying to YASB and only show the panel.
- **The settings file format** is the one Prefs writes today, so users' saved settings carry over.

A possible order of work, each step useful on its own:

1. The store: the file, the sections, the watcher and `AddonSettings`.
2. The schema format, with checks in `check.py` and the yasb-addons bot.
3. Applying sections to `settings` objects and theme and layout properties, and schemas for the built-in widgets.
4. The panel.

## Open questions

- **Precedence.** When a settings copy sets an option in QML and the settings file sets it too, which wins? In the
  Prefs examples, a theme that wraps another and sets a property in QML wins, since that replaces the property's
  binding to the settings.
- **Entries that change with other settings.** Should the schema allow a value to come from the theme, such as
  `"x-yasb": { "colors": "theme.palette" }`, or should an addon be able to adjust its schema from QML at run time?
- **Translations.** QML labels use `qsTr`. A JSON schema needs another way to carry translated titles, such as a
  `titles` map by language, or translation files beside the schema.
- **Per-bar or per-instance settings.** One section per addon gives the same settings on every bar. Some setups want
  a widget configured differently on two bars, or two copies of a widget with different options.
- **Setups without a manifest.** A config folder without `manifest.json` uses `config.json`. Should YASB write a
  manifest with an id, so two hand-made configs don't share one file?
- **Secrets.** Tokens and passwords should stay in `.env` and the `Environment` type. The schema could mark a
  setting as secret, so a panel never shows or stores it.

## Prior work

- **YASB 2's `schema.json`,** built from the pydantic models that check `config.yaml`, described every widget's
  options while they lived in `config.yaml`. This proposal brings that description back for QML widgets.
- **[yasb-gui](https://github.com/amnweb/yasb-gui),** a WinUI 3 app for editing `config.yaml` without YAML, now
  archived. Schemas would give a tool like it the information it needs for YASB 3 widgets.
- **[Prefs](https://github.com/avodahrwx/yasb-addons-prefs),** the prototype: the settings file, the sections, the
  panel and the hand-over of values to addons, running on YASB 3 today. Its [guide for addon authors](../AUTHORS.md)
  describes the contract addons follow now.

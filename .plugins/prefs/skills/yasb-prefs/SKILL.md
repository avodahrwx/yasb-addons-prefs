---
name: yasb-prefs
description: Adds support for Prefs (avodahrwx.prefs), the settings panel for YASB 3 bars, to a widget, theme, layout or config. Chooses how the addon gets its settings, which settings to offer, and how each shows in the panel. Use when the user wants a YASB addon's options changeable from a panel or from Prefs, mentions Prefs or avodahrwx.prefs, or their config folder has widgets\avodahrwx.prefs. Use it with the yasb skill, which covers writing the addon itself.
license: MIT
compatibility: YASB 3 on Windows, with Prefs (avodahrwx.prefs) on the user's bars. Compiling needs the yasb skill's scripts/check.py.
---

# Prefs support for YASB 3 addons

Prefs is a widget, `avodahrwx.prefs`, with a button on the bar that opens one panel for the settings of the user's
whole config. Each addon that supports it brings its own entries. The addon never imports Prefs: it declares a few
properties on its root, and Prefs finds them on the bar.

This skill covers only Prefs. Write the widget, theme or layout itself by the `yasb` skill's rules, and keep to
them here: options in `component Settings`, colors and fonts from the theme, data in a `DataFolder`.

The full guide is DEVELOPERS.md in https://github.com/avodahrwx/yasb-addons-prefs.

## Before you start

- Look for `widgets\avodahrwx.prefs` in the user's config folder (`%USERPROFILE%\.config\yasb`, or the folder in
  `YASB_CONFIG_HOME`). Without it, the user installs Prefs with `yasbc addons install avodahrwx.prefs` and lists
  `avodahrwx.prefs` on every bar in `config.yaml`. Ask before you change their `config.yaml`.
- Find the addon's id: the `id` in its `manifest.json`, such as `john.weather`. A widget of the user's own without a
  manifest needs an id of the same form, `login.name` in lower case.

## 1. Choose how the addon gets its values

| The addon | Way | It adds |
| --- | --- | --- |
| already saves its settings somewhere, or has its own settings popup | Keep its own settings | `prefsSave(changes)` |
| anything else | Read them with PrefsReader | `PrefsReader.qml`, `prefsReload()` |

Prefs checks for `prefsSave()`, then `prefsReload()`, then a writable `prefsValues`, and treats the addon the first
way it finds. A writable `property var prefsValues: ({})` that Prefs hands values to is the third way. Don't use it
for new code: on a bar without Prefs, the addon then runs on its defaults.

## 2. Choose the settings to offer, sparingly

The panel belongs to the user's whole config. Every entry an addon offers sits next to every other addon's, so a
config of ten widgets that each offer everything becomes a long list nobody reads. Offer the few settings people
actually change, and leave the rest in `component Settings`, where a wrapper can still reach them.

- **Start from none.** Most widgets need 0 to 3 entries. A theme, which sets the look of the whole bar, may need up to
  about 8. A widget with nothing worth changing has no `prefsItems` at all.
- **Offer a setting only when both are true:** someone who never opens a QML file would want to change it, and they
  would see the change on their bar. Good fits are accent and other colors in a theme, units, time and date formats,
  density, showing or hiding a part of a widget, and which of a few modes a click uses. A setting the addon can't
  work without, such as which service to use, belongs there too when the addon has no other way to ask for it.
- **One entry per idea.** Make one choice of modes instead of several toggles that only make sense together. An
  interval with an off switch is one choice, such as Off, 5, 15, 30 or 60 minutes, not a toggle and a slider.
- **Leave out what the theme decides,** such as a widget's own colors, fonts and corners, unless the widget is meant
  to differ from the theme. Two addons offering the same thing is worse than neither.
- **Leave out** secrets such as tokens and API keys (they belong in `.env`, read with `Environment`), paths, free
  text and hotkeys (Prefs has no text entry, on purpose), anything only a developer would change, and anything that
  differs per monitor or per bar, since every copy of an addon gets the same values.
- **Put the entries people change most first,** and use the same words as the widget's own UI. Add a `hint` only when
  the label alone could be misread.

**Propose the list to the user before you write it:** each entry with its control, a few words on why it's worth a
row, and the options you left in `Settings`. Write the entries once they agree.

For a config of many addons, the config's author can show a short list of their own first, with `items`, and set
`gather: false` to show only that (see section 5).

## 3. Write the entries

`prefsItems` is a list of entries. Each has `label`, `key`, `type` and `default`, and these by type:

| Type | Fields | Shows as |
| --- | --- | --- |
| `choice` | `choices`: plain values, or `{ value, label, color }` | Buttons for up to 4 choices, a dropdown for more, swatches when the choices have a `color` |
| `toggle` | | A switch. `default` is `true` or `false` |
| `number` | `min`, `max`, `step`, `unit` | A slider that snaps to `step`, counted from `min` |

Also `section` (a heading that starts a new, collapsible section) and `hint` (one line under the setting). An
addon's entries have no `addon` field. Values are strings, numbers, `true` or `false`; keys are plain names.

- **`default` is the value the code uses.** For a widget, that's the option in `Settings`: `default: settings.units`.
- **Choose the control for the setting.** Colors get swatches, with each `color` from the theme or palette in use, so
  they follow a flavor change. A number gets a range people actually use, a `step` that gives about 4 to 12
  positions, and a `unit` such as `px` or `min`.
- `prefsItems` is a binding, and Prefs reads it each time the panel opens, so entries can follow other settings.
- `prefsTitle` names the addon's section in the panel. Without it, the panel shows the id.

## 4. Write the code

### Read them with PrefsReader

1. Copy [assets/PrefsReader.qml](assets/PrefsReader.qml) into the addon's folder, as it is. If the folder has a
   `qmldir`, add `PrefsReader 1.0 PrefsReader.qml` to it.
2. Add `prefsId`, `stored`, `prefsValues` and `prefsReload()`, and resolve each setting from `prefsValues` with the
   option as the fallback. [assets/Widget.qml](assets/Widget.qml) is a complete widget to start from:

```qml
readonly property string prefsId: "john.weather"
readonly property PrefsReader stored: PrefsReader {
    addon: root.prefsId
}
readonly property var prefsValues: stored.values

function prefsReload() {
    stored.reload()
}

// What applies: a valid value from Prefs, otherwise the option in Settings
readonly property string units: ["metric", "imperial"].includes(prefsValues.units)
    ? prefsValues.units : settings.units
```

A theme or layout has no `component Settings`: its options are properties of its root. Bind each one to its value
in `prefsValues` with its default as the fallback, and give the entry the same default. A user's theme that wraps it
and sets the property in QML replaces the binding, so the wrapper wins.

### Keep its own settings

The addon keeps its storage, and the panel edits it. [assets/OwnSettings.qml](assets/OwnSettings.qml) keeps a JSON
file in its `DataFolder`:

- `prefsValues` shows the addon's current values, as one object. It can be read-only.
- `prefsSave(changes)` gets only the keys the user changed, saves them and returns `true`, and `prefsValues` then
  shows them. On `false`, or an error, the changes stay pending and the panel names the addon.
- If the storage can't be read, set `prefsValues` to something that isn't an object, such as `null`, and refuse to
  save. The panel greys out the addon's entries, so nothing writes over the user's file.
- On several bars, Prefs calls `prefsSave()` on one copy. Share the settings between copies through a
  `pragma Singleton` file, as the `yasb` skill shows for data every bar uses.

## 5. A config

To give a config one panel for everything in it, the config folder needs a `manifest.json` with an `id`, and a
settings copy of Prefs on every bar, such as `widgets\MyPrefs\MyPrefs.qml`:

```qml
import QtQuick
import "../avodahrwx.prefs" as Addon

Addon.Prefs {
    settings {
        title: qsTr("My config")
        items: [
            { section: qsTr("Look"), label: qsTr("Corners"), addon: "john.ocean", key: "radius", type: "number",
              min: 4, max: 12, step: 4, unit: "px", default: 8 },
        ]
    }
}
```

`config.yaml` lists `MyPrefs` on each bar in place of `avodahrwx.prefs`. The `items` show first, each with an
`addon` field, and replace an addon's own entry for the same addon and key. The addons' entries follow, unless
`gather: false`.

## Rules

Each one is a mistake that breaks the panel or loses a setting.

1. **`prefsId` is the addon's id**, exactly as in its `manifest.json`. It names the addon's section of the file.
2. **Check every value from Prefs.** The file can be edited by hand, so a value can be missing, misspelled or of
   another type. Anything unexpected is the default.
3. **Never write Prefs' settings file yourself.** Prefs merges changes and refuses to overwrite a broken file. An
   addon that wants its own storage uses `prefsSave()`.
4. **Bind to the values.** Use bindings or `onPrefsValuesChanged`, never a copy made once in `Component.onCompleted`.
5. **Don't import Prefs** or refer to its types. The addon has to load on a bar without it.
6. **Copy PrefsReader.qml unchanged**, and update it as a whole when a newer version comes out.

## Check your work

1. Compile with the `yasb` skill's `scripts/check.py`, with `PrefsReader.qml` in the folder.
2. While YASB runs, read `yasb.log` after saving. Prefs writes a line starting `Prefs:` for each entry it leaves out,
   with the reason, such as `Prefs: john.weather item 1 (Units) has type "text", but it must be choice, toggle or
   number`. `PrefsReader:` lines name a settings file that can't be read.
3. Ask the user to open the panel, change each new setting and click **Apply**. The addon changes at once.
4. With PrefsReader or `prefsSave()`, the settings also apply on a bar without Prefs: take it off one bar to try.

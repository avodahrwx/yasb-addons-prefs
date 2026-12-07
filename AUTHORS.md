# Prefs guide for addon authors

This guide is for people who write themes, layouts and widgets for [YASB](https://github.com/amnweb/yasb) 3 in QML,
and for people who put a complete YASB config together and share it. After reading it, you can:

- Make your addon's settings appear in the Prefs panel and change on the bar as soon as the user clicks **Apply**.
- Add Prefs to a config you share, and choose which settings its panel shows first.

It assumes you can write a YASB widget or theme. It doesn't cover installing or using Prefs; for that, see the
[README](README.md).

## Terms

This guide uses these terms:

**Config**
: A user's bars, theme, layout and widgets together, kept in the config folder: its `config.yaml`, and the
  themes, layouts and widgets its bars use. A whole config folder shared as an addon is a config addon.

**Config id**
: The `id` in the `manifest.json` file of the config folder, such as `john.myconfig`. Every config shared as an
  addon has one. A config folder without a manifest has the config id `config`.

**Settings file**
: The one file that holds the settings of a whole config: `CONFIG_ID.json` in Prefs' data folder,
  `%LOCALAPPDATA%\YASB\data\avodahrwx.prefs`, where `CONFIG_ID` is the config id.

**Section**
: The part of the settings file that belongs to one addon, named after the addon's id, such as `john.weather`.

**Entry**
: One setting as the panel shows it, such as a row of buttons for a widget's units.

**Settings copy**
: A small QML file in the config folder that uses the Prefs widget and sets its options, such as the panel's title.
  It's what `config.yaml` lists on the bar.

## How Prefs works

Prefs and your addon share nothing but the settings file and a few properties on your addon:

1. When a bar starts, Prefs reads the settings file and gives each addon on that bar its section.
2. When the user opens the panel, Prefs collects the entries that the theme, the layout and every widget on each bar
   offer, and shows them after the entries the config's author listed.
3. When the user clicks **Apply**, Prefs saves the changes in the settings file and gives every addon whose section
   changed its new values. The bar changes at once.

Your addon never imports Prefs. On a bar without Prefs, it still loads, on its defaults.

## The settings file

The settings file is one JSON object with a section for each addon whose settings the user changed. Each section
holds only the settings that differ from the addon's defaults:

```json
{
  "john.ocean": { "accent": "blue", "radius": 12 },
  "john.weather": { "units": "imperial" }
}
```

Sections keep addons apart, so two addons can use the same key, such as `accent`, without clashing.

Prefs handles the file this way:

- When a setting goes back to its default, Prefs removes its key. A section left empty goes too, and an empty file is
  `{}`.
- Just before it writes, Prefs reads the file again, so a change the user made by hand in the meantime stays.
- Prefs never writes over a file that isn't one JSON object or can't be read, such as a file saved as UTF-16. The
  panel names the file and greys out every entry until the user fixes or deletes it. If only one addon's section
  isn't a JSON object, the panel greys out that addon's entries.
- The settings file sits outside YASB's config folder, so installing or updating an addon or a config never touches
  it.

## Make your addon ready for Prefs

Prefs reads the settings file for you and gives your addon its section. Your addon declares a few properties on its
root object: the `Theme` of a theme, the root of a layout (`BarBase`, `Bar` or `IslandBar`), or the root item of a
widget. Prefs reaches a theme through the bar, and finds a layout or widget by looking through the bar's items.

The following properties connect your addon to Prefs:

| Property | Required | Purpose |
| --- | --- | --- |
| `readonly property string settingsId` | Yes | Your addon's id, such as `john.weather`. It names your section. |
| `property var userSettings: ({})` | Yes | Your section's values. Prefs sets it, so it can't be read-only. |
| `readonly property var prefsItems` | To appear in the panel | Your entries, in the format described in [Entries](#entries), without the `addon` field. |
| `readonly property string prefsTitle` | No | The heading above your entries. Defaults to your `settingsId`. |

To make your addon ready:

1. Add `settingsId` with your addon's id.
2. Add `userSettings`, starting as an empty object.
3. Bind each setting to its value in `userSettings`, and check the value: the user can edit the file by hand, so a
   value can be missing, misspelled or of another type. For example:

   ```qml
   readonly property string units: userSettings.units === "imperial" ? "imperial" : "metric"
   readonly property real radius: typeof userSettings.radius === "number" ? userSettings.radius : 8
   ```

4. Add `prefsItems` with an entry for each setting the panel shows. Give each entry the same `default` that your
   addon uses.
5. Optional: Add `prefsTitle` with your addon's name.

Confirm that it works:

1. Put your addon and Prefs on a bar, and run `yasbc reload`.
2. Open the Prefs panel. Your entries appear under your title.
3. Change one and click **Apply**. Your addon changes at once, and the settings file has your section with the new
   value.

### Example: a widget

The following widget shows the temperature in the units the user picks in the panel:

```qml
pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls
import Yasb.Bar

Item {
    id: root

    required property BarBase bar

    // The name of this widget's section in the config's settings file
    readonly property string settingsId: "john.weather"
    // The section's values. Prefs fills this in when the bar starts and after each Apply
    property var userSettings: ({})
    // Straight from the file, which may have been edited by hand, so anything unexpected is the default
    readonly property string units: userSettings.units === "imperial" ? "imperial" : "metric"

    // The settings as the Prefs panel shows them, under this title
    readonly property string prefsTitle: "Weather"
    readonly property var prefsItems: [
        { label: qsTr("Units"), key: "units", type: "choice", default: "metric",
          choices: [{ value: "metric", label: qsTr("Celsius") }, { value: "imperial", label: qsTr("Fahrenheit") }] },
    ]

    implicitWidth: label.implicitWidth
    implicitHeight: label.implicitHeight

    Label {
        id: label

        anchors.verticalCenter: parent.verticalCenter
        text: root.units === "imperial" ? "70 °F" : "21 °C"
    }
}
```

How it works:

- Every setting binds to `userSettings`. When Prefs sets `userSettings`, every setting and everything bound to it
  updates.
- `units` accepts only `"imperial"` and treats anything else as `"metric"`, the default.
- The entry's `default`, `"metric"`, matches the default in `units`. If they differed, the panel would show one value
  while the bar used the other until the user changed the setting.

A theme or layout takes the same properties on its root.

### What leaving the reading to Prefs means

Your addon gets less code this way, and depends on Prefs for its settings:

- **Your addon needs Prefs on its bar to get its settings.** On a bar without Prefs, or in a config without it, your
  addon runs on its defaults and the settings file has no effect on it. Settings the user edits by hand also reach
  your addon through Prefs, after `yasbc reload`.
- **The values arrive just after your addon is created.** Prefs gives them out once the bar is built and before it
  appears, so the bar never shows the defaults. Code that runs once in `Component.onCompleted` still sees the
  defaults, so use bindings or `onUserSettingsChanged` for anything that depends on a setting.
- **Changes show at once.** After **Apply**, Prefs sets `userSettings` on every addon on its bar whose section
  changed. No reload is needed.
- **YASB's live reload works.** When you save a widget's or layout's file, YASB builds the bar again, Prefs
  included. When you save only the theme's file, YASB swaps in a new theme, and Prefs gives it its values again.
- **Don't change `userSettings` yourself.** Prefs replaces the whole object, and never saves what you put in it.

### Read the settings file yourself

To make your settings work without Prefs, your addon can read the settings file itself. Give it a function named
`reloadSettings()` that reads the file again: Prefs then calls it after each **Apply**, instead of setting
`userSettings`.

The following theme reads its accent and corner size from its section, with or without Prefs:

```qml
pragma ComponentBehavior: Bound

import QtQuick
import Yasb
import Yasb.Themes

Theme {
    id: ocean

    property string accent: setting("accent", "teal")
    property real radius: setting("radius", 8)

    // The name of this theme's section in the config's settings file
    readonly property string settingsId: "john.ocean"
    // This theme's settings: read when the theme loads, and again by reloadSettings()
    property var userSettings: readSettings()

    // The settings as the Prefs panel shows them, under this title
    readonly property string prefsTitle: "Ocean"
    readonly property var prefsItems: [
        { label: qsTr("Accent"), key: "accent", type: "choice", default: "teal",
          choices: [{ value: "teal", label: qsTr("Teal"), color: "#2aa198" },
                    { value: "blue", label: qsTr("Blue"), color: "#4a90d9" }] },
        { label: qsTr("Corners"), key: "radius", type: "number", min: 0, max: 16, step: 2, unit: "px", default: 8 },
    ]

    // This theme's section of the config's settings file, <config id>.json in Prefs' data folder. The config id is
    // the id in the config folder's manifest.json, or "config" without one. No file, no section or a broken file is no
    // settings
    function readSettings(): var {
        let configId = "config"
        if (FileStore.exists("manifest.json")) {
            try {
                const manifest = JSON.parse(FileStore.read("manifest.json"))
                if (typeof manifest?.id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(manifest.id))
                    configId = manifest.id
            } catch (error) {
                // A broken manifest leaves the config id as "config"
            }
        }
        const file = "%LOCALAPPDATA%\\YASB\\data\\avodahrwx.prefs\\" + configId + ".json"
        if (!FileStore.exists(file))
            return {}
        try {
            const section = JSON.parse(FileStore.read(file))?.[settingsId]
            return section !== null && typeof section === "object" && !Array.isArray(section) ? section : {}
        } catch (error) {
            console.warn(`Ocean: ${file} isn't valid JSON, so the defaults are used: ${error}`)
            return {}
        }
    }

    // Prefs calls this after it saves the file
    function reloadSettings() {
        userSettings = readSettings()
    }

    // A setting from the section, or the default when it isn't set or has a value of another type
    function setting(name: string, fallback: var): var {
        const value = userSettings[name]
        return typeof value === typeof fallback ? value : fallback
    }

    colors {
        accent: ocean.accent === "blue" ? "#4a90d9" : "#2aa198"
    }

    popup {
        radius: ocean.radius
    }

    menu {
        radius: ocean.radius
    }
}
```

How it works:

- `readSettings()` finds the config id in the config folder's `manifest.json`. `FileStore` reads a relative path from
  the config folder.
- `readSettings()` returns only your section, and an empty object when the file, the section or the JSON is missing
  or broken.
- `setting()` returns the default when your section holds a value of another type, such as `"8"` for a number.
- Copy `readSettings()`, `reloadSettings()` and `setting()` as they are, and change only the name in the warning.
- A theme of the user's own that wraps yours can still set `accent: "blue"` in QML. That replaces the binding, so it
  overrides the file.

### Entries that follow your settings

`prefsItems` is an ordinary binding, so it can depend on your settings. For example, a theme with several palettes
can color its accent swatches from the palette in use. Prefs collects the entries again each time the panel opens
and after each **Apply**, so the swatches change with the palette.

Both examples are complete files in this repository's `.tests/examples` folder, where the tests compile them and
run them.

## Add Prefs to a config you share

If you share a whole YASB config, ship Prefs on its bars, so your users get one panel for everything in it.

Before you begin, give your config folder a `manifest.json` with an `id`, as every config shared as an addon needs.
The settings file is named after that id, so your config's settings stay apart from those of other configs.

To add Prefs:

1. To install Prefs into your config, run the following command:

   ```powershell
   yasbc addons install https://github.com/avodahrwx/yasb-addons-prefs
   ```

   The widget goes in your config folder's `widgets\avodahrwx.prefs` folder, so it ships with your config.

2. Create a settings copy in `widgets\MyPrefs\MyPrefs.qml`, with your config's name as the title:

   ```qml
   import QtQuick
   import "../avodahrwx.prefs" as Addon

   Addon.Prefs {
       settings {
           title: qsTr("My config")
           tooltip: qsTr("My config's settings")
       }
   }
   ```

3. In `config.yaml`, add `MyPrefs` to the widgets of every bar. On a bar without Prefs, the addons don't offer their
   entries, and those that leave the reading to Prefs run on their defaults.
4. Run `yasbc reload`.

Confirm that the panel opens from each bar and shows the settings of the addons in your config.

### List entries of your own

By default the panel shows what your addons offer, in the order Prefs finds them: the theme, the layout, then the
widgets. To show entries of your own first, list them in `items` in your settings copy:

```qml
items: [
    { section: qsTr("Look"), label: qsTr("Corners"), addon: "john.ocean", key: "radius", type: "number",
      min: 4, max: 12, step: 4, unit: "px", default: 8 },
]
```

Your entries work this way:

- Your entries come first, in your order. The addons' entries follow, under their titles.
- An entry an addon offers for an addon and key you already list is left out, so yours wins. In the example, the
  corners show once, with your narrower range.
- Each of your entries needs an `addon` field: the `settingsId` of the addon that uses it.
- You can show a setting that an addon doesn't offer, as long as the addon reads its section.
- To show only your entries, set `gather: false`.

## Entries

An entry describes one setting in the panel. In an addon's `prefsItems`, an entry has no `addon` field: Prefs puts it
in the addon's own section. In a settings copy's `items`, it needs one.

An entry has the following fields:

| Field | Required | Description |
| --- | --- | --- |
| `label` | Yes | The entry's name in the panel. |
| `addon` | In `items` only | The id of the addon whose section holds the value, such as `john.ocean`. Letters, digits, dots, hyphens and underscores, starting with a letter or digit. |
| `key` | Yes | The key in that section. |
| `type` | Yes | `choice`, `toggle` or `number`. |
| `default` | Yes | The addon's own default for the key. The panel shows it when the section doesn't set the key, and **Reset to defaults** returns to it. |
| `section` | No | A heading above this entry; it and the entries after it form a section that opens and closes. An addon's first entry without one gets the addon's `prefsTitle`. |
| `hint` | No | One line of help under the entry. |
| `choices` | For `choice` | The values to choose from. |
| `min`, `max`, `step` | For `number` | The slider's range and step. |
| `unit` | No | Text after a number, such as `px`. |

Prefs leaves out an entry that breaks a rule, and writes the reason to YASB's log, with the entry's place: for
example, `Prefs: john.weather item 1 (Units) has type "text", but it must be choice, toggle or number`. An entry
breaks a rule when it misses a required field, has an unknown type, has a `default` that isn't one of its choices or
is outside its range, or repeats the addon and key of an earlier entry.

### Choices

`choices` is a list of plain values, or of objects with a `value` and an optional `label` and `color`. The choices
decide how the entry looks:

- Up to four choices show as a row of buttons.
- More than four show as a dropdown.
- If any choice has a `color`, they all show as color swatches, with the chosen one's label beside the entry's label.

The following entries show each style:

```qml
// Buttons
{ label: qsTr("Density"), key: "density", type: "choice", default: "relaxed",
  choices: [{ value: "relaxed", label: qsTr("Relaxed") }, { value: "compact", label: qsTr("Compact") }] },

// A dropdown: more than four choices. A plain value is its own label
{ label: qsTr("Language"), key: "language", type: "choice", default: "en", choices: ["en", "de", "fr", "es", "nl"] },

// Color swatches
{ label: qsTr("Accent"), key: "accent", type: "choice", default: "teal",
  choices: [{ value: "teal", label: qsTr("Teal"), color: "#2aa198" },
            { value: "blue", label: qsTr("Blue"), color: "#4a90d9" }] },
```

A value can be a string, a number, `true` or `false`, and the settings file stores it with that type.

### Toggles and numbers

The following entries show a switch and a slider:

```qml
// A switch
{ label: qsTr("Weekday"), hint: qsTr("Shown before the date"), key: "weekday", type: "toggle", default: true },

// A slider, with its value beside the label
{ label: qsTr("Corners"), key: "radius", type: "number", min: 0, max: 16, step: 2, unit: "px", default: 8 },
```

The slider snaps to `step`, counted from `min`.

## The widget's options

Set these options in the `settings` of a settings copy:

| Option | Default | Description |
| --- | --- | --- |
| `title` | `"Settings"` | The panel's heading. |
| `tooltip` | The title | The text shown when the pointer rests on the button. |
| `items` | `[]` | Your own entries, shown first. |
| `gather` | `true` | If true, the addons' entries follow yours. If false, the panel shows only yours. |
| `settingsFile` | The config's settings file | The file Prefs reads and writes. |
| `icon` | `"\ue712"` | The button's glyph from Segoe Fluent Icons: the "more" dots. |
| `iconRotation` | `90` | Degrees to turn the glyph; 90 makes the dots vertical. Use `0` for a glyph that's already upright. |
| `buttonWidth` | `6` | The button's width on the bar. Fonts don't report how wide a glyph is drawn, so set this to suit your glyph, such as its `iconSize`. |
| `clickMargin` | `4` | Room past the button on each side that takes clicks too, so a thin button is easy to hit. Keep it at most half the space between widgets, or it reaches the next one. |
| `iconFont`, `iconSize`, `textColor` | The bar's icon font and size, and the theme's secondary text color | The button's look. |
| `popupWidth` | `340` | The panel's width. |
| `swatchSize` | `20` | The size of the color swatches. |

The panel's colors, fonts, corners and spacing come from the theme. Each has an option too, such as `popupColor`,
`popupFont` and `dropdownColor`. For the full list, see `component Settings` at the top of `Prefs.qml`.

## Things to know

- **An editor can block saving.** Prefs saves by writing a temporary file and putting it in the settings file's
  place, which Windows refuses while another program has the file open. The panel then says it couldn't save.
  Closing the file in the editor and clicking **Apply** again saves it.
- **The panel asks before it drops changes.** While changes aren't applied, a click outside the panel, a click on
  the bar or Escape shows **Apply your changes?** with **Apply** and **Discard**.
- **There's no text entry.** A free text field would let a typo into a file the bar reads, so there's no `text`
  type.
- **Keys are plain names.** Prefs reads and writes only the top level of a section, so use keys such as `accent` or
  `barBorder`.
- **An addon on several bars** offers its entries once, and every copy of it gets the same section, so a setting
  applies to all of them.

## What's next

- To install and use Prefs, see the [README](README.md).
- For how these ideas could become part of YASB itself, with a settings schema for every addon, see
  [Settings for YASB 3 addons: a proposal](.github/yasb-integration.md).
- For a complete config that uses Prefs, see [Catelier](https://github.com/avodahrwx/catelier), a YASB config
  in the Catppuccin colors. Its theme, Purrlescence, reads its own settings file and offers seven entries, including
  accent swatches that follow the flavor in use.

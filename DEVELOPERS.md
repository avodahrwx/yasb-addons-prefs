# Prefs for developers

This guide is for people who write themes, layouts and widgets for [YASB](https://github.com/amnweb/yasb) 3, and for
people who share a whole config. It starts with how YASB 3 keeps settings, shows where Prefs fits in, and then covers
what you need to support Prefs in an addon or ship it in a config. For installing and using Prefs, see the
[README](README.md).

## How YASB 3 keeps settings

YASB 3 has no settings file of its own. A setting lives in one of three places, each further from the code than the
last, and each kept through more kinds of update:

```mermaid
flowchart TB
    subgraph data["%LOCALAPPDATA%\YASB\data: kept through every update"]
        store["An addon's data folder"]
    end
    subgraph config["Config folder: replaced when you install a config addon"]
        copy["A settings copy or wrapper<br>widgets\MyClock\MyClock.qml"]
        subgraph addon["An addon's folder: replaced when the addon updates"]
            defaults["component Settings<br>the defaults"]
        end
    end
    copy -- "sets options on" --> defaults
    defaults -. "reads and writes, with FileStore" .-> store
```

1. **The defaults, in the addon's QML.** A widget keeps its options in `component Settings` at the top of its file.
   A theme or layout keeps them as properties of its root. An update replaces the whole folder, so edits made there
   are lost.
2. **A settings copy, in the config folder.** For one of YASB's own widgets, `yasbc addons install Clock` writes
   `widgets\Clock\Clock.qml` with every option, to change in QML. For an addon, the user writes a small wrapper of
   their own that sets its options. Both outlive an addon update, but not the install of a config addon, which
   replaces the whole config folder after saving a backup.
3. **A data folder, outside the config folder.** `DataFolder` gives each addon its own folder in
   `%LOCALAPPDATA%\YASB\data`, and `FileStore` reads and writes files there. Updates never touch it.

So YASB gives an addon a place to keep settings that survive everything, but no way to edit them, and no signal
when a file changes. Changing a setting still means writing QML.

## Where Prefs fits

Prefs uses the third layer. It keeps the settings of a whole config in one file in its own data folder, edits that
file from a panel on the bar, and hands each addon its values:

```mermaid
sequenceDiagram
    actor User
    participant File as Settings file
    participant Prefs as Prefs, on each bar
    participant Addon as Your addon
    Note over File,Addon: When a bar starts
    Prefs->>File: read
    Prefs->>Addon: userSettings = its section
    Note over File,Addon: When the user opens the panel
    Prefs->>Addon: collect prefsItems
    User->>Prefs: change settings, click Apply
    Prefs->>File: write
    Prefs->>Addon: userSettings = its new section,<br>or call reloadSettings()
```

Your addon never imports Prefs. It declares a few properties, and Prefs finds them on the bar. On a bar without
Prefs, your addon still loads, on its defaults.

The layers below still work. When a setting is a property a wrapper can set, as in the Ocean theme below, a value
set in QML replaces the binding to the file, so the wrapper wins.

## The settings file

The file is `%LOCALAPPDATA%\YASB\data\avodahrwx.prefs\CONFIG_ID.json`. `CONFIG_ID` is the `id` in the config folder's
`manifest.json`, such as `john.myconfig`, or `config` when there's no manifest, so each config has a file of its own.

It holds one section per addon, named after the addon's id, with only the values that differ from the defaults:

```json
{
  "john.ocean": { "accent": "blue", "radius": 12 },
  "john.weather": { "units": "imperial" }
}
```

- Sections keep addons apart, so two addons can use the same key. Keys are plain names at the top of the section.
- When a value goes back to its default, Prefs removes its key, and a section left empty goes too.
- Prefs writes to a temporary file and puts it in place of the old one. Windows refuses that while an editor has the
  file open, and the panel then says it couldn't save.
- Just before it writes, Prefs reads the file again, so a change made by hand in the meantime stays.
- Prefs never writes over a file that isn't one JSON object. The panel greys out the entries until the file is fixed
  or deleted. If only one section is broken, only that addon's entries are greyed out.

To edit the file by hand, keep it one JSON object, save and close it, and run `yasbc reload`. Which panel sections
are open is kept in `sections.json` beside it.

## Support Prefs in your addon

Add these properties to your addon's root: the root item of a widget, the `Theme` of a theme, or the root of a
layout.

| Property | Required | Purpose |
| --- | --- | --- |
| `readonly property string settingsId` | Yes | Your addon's id, such as `john.weather`. It names your section. |
| `property var userSettings: ({})` | Yes | Your section's values. Prefs sets it, so it can't be read-only. |
| `readonly property var prefsItems` | To appear in the panel | Your [entries](#entries), without an `addon` field. |
| `readonly property string prefsTitle` | No | The heading above your entries. Defaults to `settingsId`. |

Then bind each setting to its value in `userSettings`. The file can be edited by hand, so treat anything you don't
expect as the default:

```qml
readonly property string units: userSettings.units === "imperial" ? "imperial" : "metric"
readonly property real radius: typeof userSettings.radius === "number" ? userSettings.radius : 8
```

The following widget shows the temperature in the units the user picks:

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

Keep these in mind:

- **Give each entry the same `default` your code uses.** If they differ, the panel shows one value while the bar uses
  the other.
- **Use bindings, or `onUserSettingsChanged`.** Prefs hands over the values just after the bar is built, before it
  appears. Code in `Component.onCompleted` still sees the defaults.
- **Don't change `userSettings` yourself.** Prefs replaces the whole object, and never saves what you put in it.
- **`prefsItems` can follow your settings.** It's an ordinary binding, and Prefs reads it each time the panel opens.
  A theme can color its accent swatches from the palette in use, for example.
- **An addon on several bars** offers its entries once, and every copy of it gets the same section.

To check your work, put your addon and Prefs on a bar and run `yasbc reload`. Your entries appear in the panel, and
after **Apply** your addon changes at once and the file has your section.

### Read the file yourself

With `userSettings` alone, your addon depends on the Prefs widget to hand it its values. On a bar where the user
hasn't put Prefs, or after they take it off their bars, your addon runs on its defaults, even though the settings file
still holds what they chose.

If your settings should apply wherever your addon runs, read the file yourself:

1. Read your section when your addon loads, and keep it in `userSettings`.
2. Add a `reloadSettings()` function that reads it again.

Prefs sees the function and changes how it treats your addon. It doesn't hand over values when the bar starts,
since your addon has already read them, and after each **Apply** it calls `reloadSettings()` instead of setting
`userSettings`. The panel works the same either way.

The following theme does this. Copy `readSettings()`, `reloadSettings()` and `setting()` as they are, and change only
the name in the warning:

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

`FileStore` reads a relative path, here `manifest.json`, from the config folder. A hand edit still shows only after
`yasbc reload`, since YASB can't tell the theme the file changed.

Both examples are complete files in `.tests/examples`, where the tests compile and run them.

## Entries

An entry is one setting in the panel:

| Field | Required | Description |
| --- | --- | --- |
| `label` | Yes | The setting's name in the panel. |
| `key` | Yes | The key in the section. |
| `type` | Yes | `choice`, `toggle` or `number`. |
| `default` | Yes | The addon's own default. The panel shows it when the key isn't set, and **Reset to defaults** returns to it. |
| `addon` | In a config's `items` only | The `settingsId` of the addon whose section holds the value. |
| `section` | No | A heading that starts a new section of the panel, which opens and closes. |
| `hint` | No | One line of help under the setting. |
| `choices` | For `choice` | The values to choose from. |
| `min`, `max`, `step` | For `number` | The slider's range and step. The slider snaps to `step`, counted from `min`. |
| `unit` | No | Text after a number, such as `px`. |

`choices` is a list of plain values, or of objects with a `value` and an optional `label` and `color`. Up to four
show as buttons, more as a dropdown, and choices with a `color` as swatches. A value can be a string, a number,
`true` or `false`, and the file keeps its type. There's no text type, so a typo can't reach a file the bar reads.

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

// A switch
{ label: qsTr("Weekday"), hint: qsTr("Shown before the date"), key: "weekday", type: "toggle", default: true },

// A slider, with its value beside the label
{ label: qsTr("Corners"), key: "radius", type: "number", min: 0, max: 16, step: 2, unit: "px", default: 8 },
```

Prefs leaves out an entry that breaks a rule and writes why to YASB's log, for example
`Prefs: john.weather item 1 (Units) has type "text", but it must be choice, toggle or number`.

## Ship Prefs in a config

If you share a whole config, ship Prefs with it so your users get one panel for everything in it. Your config needs a
`manifest.json` with an `id`, which names its settings file.

1. Install Prefs into your config folder:

   ```powershell
   yasbc addons install avodahrwx.prefs
   ```

2. Create a settings copy, `widgets\MyPrefs\MyPrefs.qml`, with your config's name as the panel's title:

   ```qml
   import QtQuick
   import "../avodahrwx.prefs" as Addon

   Addon.Prefs {
       settings {
           title: qsTr("My config")
       }
   }
   ```

3. In `config.yaml`, add `MyPrefs` to the widgets of every bar, and run `yasbc reload`.

The same settings copy works for anyone who wants to change the panel's title or look on their own bar: put
`MyPrefs` on the bars in place of `avodahrwx.prefs`. Updating Prefs leaves it alone.

### List entries of your own

The panel shows what your addons offer: the theme, the layout, then the widgets. To show entries of your own first,
list them in `items` in your settings copy, each with an `addon` field:

```qml
items: [
    { section: qsTr("Look"), label: qsTr("Corners"), addon: "john.ocean", key: "radius", type: "number",
      min: 4, max: 12, step: 4, unit: "px", default: 8 },
]
```

An addon's entry for an addon and key you already list is left out, so yours wins: here the corners show once, with
your narrower range. You can also list a setting an addon reads but doesn't offer. To show only your entries, set
`gather: false`.

### The widget's options

Set these in the `settings` of a settings copy:

| Option | Default | Description |
| --- | --- | --- |
| `title` | `"Settings"` | The panel's heading. |
| `tooltip` | The title | The text shown when the pointer rests on the button. |
| `items` | `[]` | Your own entries, shown first. |
| `gather` | `true` | If false, the panel shows only your entries. |
| `settingsFile` | The config's settings file | The file Prefs reads and writes. |
| `icon` | `""` | The button's glyph from Segoe Fluent Icons: the "more" dots. |
| `iconRotation` | `90` | Degrees to turn the glyph; 90 makes the dots vertical. |
| `buttonWidth` | `6` | The button's width on the bar. Fonts don't report how wide a glyph is drawn, so set this to suit your glyph. |
| `clickMargin` | `4` | Room past the button on each side that takes clicks too. Keep it at most half the space between widgets. |
| `iconFont`, `iconSize`, `textColor` | From the bar and theme | The button's look. |
| `popupWidth` | `340` | The panel's width. |
| `swatchSize` | `20` | The size of the color swatches. |

The panel's colors, fonts and corners come from the theme, and each has an option too, such as `popupColor`. For the
full list, see `component Settings` at the top of `Prefs.qml`.

## See also

- [Addons that support Prefs](README.md#addons-that-support-prefs).
- [Catelier](https://github.com/avodahrwx/catelier), a complete config with Prefs. Its Purrlescence theme reads its
  own settings file, and its accent swatches follow the flavor in use.

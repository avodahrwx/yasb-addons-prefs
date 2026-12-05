# Prefs for addon authors

Prefs gives your users one small panel for the settings of their whole setup: the theme, the layout and the widgets
on their bars. This guide is for two kinds of authors:

- **Addon authors**, who write a theme, layout or widget: [make your addon ready for Prefs](#make-your-addon-ready-for-prefs),
  and its settings show in the panel of any setup it's added to.
- **Setup authors**, who put a config together from addons: [put Prefs on the bar](#put-prefs-on-the-bar), and
  optionally list entries of your own.

## How it fits together

1. A setup keeps all its settings in one file, `%LOCALAPPDATA%\YASB\settings\<setup id>.json`. The setup id is the
   `id` in the config folder's `manifest.json`, which every config shared as an addon has: `avodahrwx.catelier` for
   Catelier. Without a manifest, the file is `config.json`. The folder sits outside YASB's config folder, so
   installing or updating an addon or a config never touches it.
2. Each addon has a section of its own in that file, named after its id. Two addons can use the same key names
   without clashing.
3. When the bar starts, Prefs hands each addon on it its section. Anything the section doesn't set keeps the default
   written in the addon's QML.
4. When the panel opens, Prefs asks the theme, the layout and every widget on each bar for the entries they offer,
   and shows them after the setup author's own.
5. When the user presses **Apply**, Prefs saves the file and hands every addon on the bars whose section changed its
   new values, so the change shows on the spot.

A few properties are the whole interface between Prefs and an addon. An addon never imports Prefs, so it still loads
for people who don't have it, on its defaults; [What leaving the reading to Prefs means](#what-leaving-the-reading-to-prefs-means)
has the details.

## The settings file

One JSON object, with a section for each addon that has settings the user changed. Each section holds only the
settings that differ from their defaults:

```json
{
  "avodahrwx.purrlescence": { "accent": "blue", "barBorder": "accent" },
  "john.weather": { "units": "imperial" }
}
```

- When a setting goes back to its default, Prefs removes its key, and a section left empty goes too. When nothing is
  left the file is `{}`.
- Prefs reads the file again just before it writes, so a change the user made by hand in the meantime is kept.
- If the file isn't one JSON object, or exists but can't be read (saved as UTF-16, for example), Prefs never writes
  over it. The panel names the file, and its entries are greyed out until it's fixed or deleted. A section that isn't
  an object greys out that addon's entries the same way.
- Users can edit the file themselves. A hand edit shows after `yasbc reload`, or the next time Prefs applies a
  change.

## Make your addon ready for Prefs

Prefs reads the settings file for you and hands your addon its section. Your addon declares a few properties on its
root: the `Theme` of a theme, the root of a layout (`BarBase`, `Bar` or `IslandBar`), or the root item of a widget.
Prefs finds a theme through the bar, and a layout or widget by looking through the bar's items.

| Property | Needed | What it is |
| --- | --- | --- |
| `readonly property string settingsId` | yes | Your addon's id, such as `john.weather`: the name of its section |
| `property var userSettings: ({})` | yes | Your section's values, which Prefs fills in. Not read-only, so Prefs can set it |
| `readonly property var prefsItems` | to show in the panel | The entries for your settings, as in [Entries](#entries), without `addon` |
| `readonly property string prefsTitle` | no | The heading above your entries. Your `settingsId` when you leave it out |

This widget shows the temperature in the units the user picks:

```qml
pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls
import Yasb.Bar

Item {
    id: root

    required property BarBase bar

    // The name of this widget's section in the setup's settings file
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

- Bind your settings to `userSettings`. When Prefs sets it, every setting and everything bound to it updates.
- Check each value. `userSettings` holds what's in the file, which the user may have edited by hand, so a value can
  be missing, misspelled or of another type. Above, anything but `"imperial"` means Celsius. For a number, something
  like `typeof userSettings.radius === "number" ? userSettings.radius : 8` does it.
- Keep each entry's `default` the same as the default your addon uses. If they differ, the panel shows one value while
  the bar uses the other until the user changes the setting.
- Don't change `userSettings` yourself. Prefs replaces it whole, and never saves what you put there.

A theme or layout takes the same properties on its root.

### What leaving the reading to Prefs means

- **Your addon needs Prefs on its bar to get its settings.** On a bar without Prefs, or in a config without it,
  your addon runs on its defaults, and the settings file has no effect on it. Settings a user edits by hand reach it
  through Prefs too: they show after `yasbc reload` when Prefs is on the bar.
- **The values arrive just after your addon is made.** Prefs hands them over once the bar is built, before it shows,
  so the bar never appears with the defaults. But code that runs once in `Component.onCompleted` still sees the
  defaults. Use bindings, or `onUserSettingsChanged`, for anything that depends on a setting.
- **Changes show at once.** After Apply, Prefs sets `userSettings` on every addon on the bars whose section changed,
  so no reload is needed.
- **YASB's live reload is covered.** When you save a widget's or layout's file, YASB builds the bar again, Prefs with
  it. When only the theme's file changed, YASB swaps in a new theme, and Prefs hands it its values again.

### Reading the file yourself

To keep your settings working without Prefs, your addon can read the setup's file itself, as the Purrlescence theme
does. Give it a `reloadSettings()` function: Prefs then calls that after each Apply, and leaves `userSettings` to your
addon. This theme reads its accent and corners from its section, with or without Prefs:

```qml
pragma ComponentBehavior: Bound

import QtQuick
import Yasb
import Yasb.Themes

Theme {
    id: ocean

    property string accent: setting("accent", "teal")
    property real radius: setting("radius", 8)

    // The name of this theme's section in the setup's settings file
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

    // This theme's section of %LOCALAPPDATA%\YASB\settings\<setup id>.json. The setup id is the id in the config
    // folder's manifest.json, or "config" without one. No file, no section or a broken file is no settings
    function readSettings(): var {
        let setup = "config"
        if (FileStore.exists("manifest.json")) {
            try {
                const manifest = JSON.parse(FileStore.read("manifest.json"))
                if (typeof manifest?.id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(manifest.id))
                    setup = manifest.id
            } catch (error) {
                // A broken manifest leaves the setup id as "config"
            }
        }
        const file = "%LOCALAPPDATA%\\YASB\\settings\\" + setup + ".json"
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

- `FileStore` reads a relative path from the config folder, so `manifest.json` is the config's own manifest.
- Copy `readSettings()`, `reloadSettings()` and `setting()` as they are, and change only the name in the warning.
- A theme of the user's own that wraps yours can still set `accent: "blue"` in QML. That replaces the binding, so it
  wins over the file.

`prefsItems` is an ordinary binding, so it can follow your settings. Purrlescence colors its accent dots from the
flavor in use; Prefs asks for the entries again each time the panel opens and after each Apply, so the dots change
with the flavor.

Both examples are complete files in this repository's `.tests/examples`, where the tests compile them and run them.

## Put Prefs on the bar

Install Prefs into your config, then make a settings copy of the widget in your config folder, as YASB does for its
own widgets. Saved as `widgets\MyPrefs\MyPrefs.qml`:

```qml
import QtQuick
import "../avodahrwx.prefs" as Addon

Addon.Prefs {
    settings {
        title: qsTr("My setup")
        tooltip: qsTr("My setup's settings")
    }
}
```

Then put `MyPrefs` in a slot of every bar in `config.yaml`. Prefs only reaches the bars it's on: on a bar without
it, the addons don't offer their entries, and those that leave the reading to Prefs run on their defaults.

That's all a setup of Prefs-ready addons needs. To show entries of your own first, list them in `items`:

```qml
items: [
    { section: qsTr("Look"), label: qsTr("Corners"), addon: "john.ocean", key: "radius", type: "number",
      min: 4, max: 12, step: 4, unit: "px", default: 8 },
]
```

- Your entries come first, in your order. The addons' entries follow, under their titles.
- An addon's entry for an addon and key you already list is left out, so yours wins. Above, the corners show once,
  with your narrower range.
- Use your entries to pick and order the settings your setup shows first, or to show a setting of an addon that
  doesn't offer it, as long as the addon has a `settingsId` and takes its section through `userSettings` or by
  reading the file itself.
- `gather: false` shows only your entries.

## Entries

An entry is one setting in the panel. In an addon's `prefsItems` it has no `addon`: Prefs puts it in the addon's own
section. In a setup author's `items` it needs one.

| Field | Needed | Meaning |
| --- | --- | --- |
| `label` | yes | The entry's name in the panel |
| `addon` | in `items` | The id of the addon whose section holds the value, such as `john.ocean`. Letters, digits, dots, dashes and underscores |
| `key` | yes | The key in that section |
| `type` | yes | `choice`, `toggle` or `number` |
| `default` | yes | The addon's own default for the key. Prefs shows it when the section doesn't set the key, and Reset goes back to it |
| `section` | no | Starts a heading above this entry. An addon's first entry without one gets its `prefsTitle` |
| `hint` | no | One line of help under the entry |
| `choices` | for `choice` | The values to pick from |
| `min`, `max`, `step` | for `number` | The slider's range and step |
| `unit` | no | Shown after a number, such as `px` |

An entry that breaks a rule is left out of the panel, and YASB's log says which one and why: a missing field, an
unknown type, a `default` that isn't one of the choices or is outside the number's range, or a second entry with the
same addon and key. The log names an addon's entries by the addon, such as `john.weather item 1 (Units)`.

### Choices

`choices` is a list of plain values, or of objects with a `value` and an optional `label` and `color`. How the entry
looks depends on them:

- Up to four choices show as a row of buttons.
- More than four show as a dropdown.
- If any choice has a `color`, they all show as colored dots, with the chosen one's name beside the label.

```qml
// Buttons
{ label: qsTr("Density"), key: "density", type: "choice", default: "relaxed",
  choices: [{ value: "relaxed", label: qsTr("Relaxed") }, { value: "compact", label: qsTr("Compact") }] },

// A dropdown: more than four choices. Plain values are their own labels
{ label: qsTr("Language"), key: "language", type: "choice", default: "en", choices: ["en", "de", "fr", "es", "nl"] },

// Colored dots
{ label: qsTr("Accent"), key: "accent", type: "choice", default: "teal",
  choices: [{ value: "teal", label: qsTr("Teal"), color: "#2aa198" },
            { value: "blue", label: qsTr("Blue"), color: "#4a90d9" }] },
```

A value can be text, a number or `true`/`false`, and the file stores it as that type.

### Toggles and numbers

```qml
// A switch
{ label: qsTr("Weekday"), hint: qsTr("Shown before the date"), key: "weekday", type: "toggle", default: true },

// A slider, its value shown beside the label
{ label: qsTr("Corners"), key: "radius", type: "number", min: 0, max: 16, step: 2, unit: "px", default: 8 },
```

The slider snaps to `step`, counted from `min`.

## The widget's options

Set these in your copy's `settings`:

| Option | Default | Meaning |
| --- | --- | --- |
| `title` | `"Settings"` | The panel's header |
| `tooltip` | the title | Shown when the pointer rests on the button |
| `items` | `[]` | Your own entries, shown first |
| `gather` | `true` | Whether the addons' entries follow yours |
| `settingsFile` | the setup's file | Where the settings are, for an unusual setup |
| `icon` | `"\ue712"` | Segoe Fluent's "more" dots |
| `iconRotation` | `90` | Turns the dots upright. Set `0` for an icon that's already the right way up |
| `buttonWidth` | `6` | The button's width on the bar. Fonts don't report how wide a glyph is drawn, so set this for your icon, such as its `iconSize` |
| `iconFont`, `iconSize`, `textColor` | the bar's icon font and size, `colors.textSecondary` | The button's look |
| `popupWidth` | `340` | The panel's width |
| `swatchSize` | `20` | The colored dots' size |

The panel's colors, fonts, corners and spacing come from the theme. Each has an option too, such as `popupColor`,
`popupFont` or `dropdownColor`; see `component Settings` at the top of `Prefs.qml` for the full list.

## Things to know

- **An editor can block saving.** Prefs saves by writing a temporary file and swapping it in, which Windows refuses
  while another program holds the file open, and some editors do. The panel then says it couldn't save. Close the
  file in the editor and press Apply again.
- **Closing with changes asks first.** While changes aren't applied, a click outside the panel, on the bar or Escape
  shows "Apply your changes?" with Apply and Discard.
- **No text entries.** A free text field would let a typo into a file the bar reads, so there's no `text` type.
- **Keys are plain names.** Prefs reads and writes the top level of an addon's section only, so use keys such as
  `accent` or `barBorder`.
- **An addon on several bars** offers its entries once, and each copy of it gets the same section, so the setting
  applies to all of them.

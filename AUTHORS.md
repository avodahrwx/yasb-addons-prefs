# Prefs for addon authors

Prefs gives your users one small panel for the settings you pick from your theme, layout and widgets. This guide is
for the person putting that setup together: how the settings are stored, how to list them in the panel, and how to
make your own addon read them.

## How it fits together

1. Each addon keeps its settings in its own file, `%LOCALAPPDATA%\YASB\settings\<addon id>.json`. The folder sits
   outside YASB's config folder, so installing or updating an addon or a config never touches it.
2. Your addon reads its file when it loads. Anything the file doesn't set keeps the default you wrote in your QML.
3. You list the settings the panel shows in a settings copy of the Prefs widget. Each entry names a file and a key.
4. When the user presses **Apply**, Prefs saves the files and asks the theme and layout of every bar to read them
   again. Those that can do it change on the spot. The rest change the next time YASB loads them, and Prefs offers a
   **Reload YASB** button for that.

The panel and the files are the whole interface between Prefs and your addon. Your addon never imports Prefs, so it
keeps working for people who don't have it.

## The settings file

One JSON object holding only the settings that differ from their defaults:

```json
{
  "accent": "blue",
  "radius": 12
}
```

- The file is named after the addon's id: `john.ocean.json` for the addon `john.ocean`.
- When a setting goes back to its default, Prefs removes its key, so the file stays short. When nothing is left the
  file is `{}`.
- Prefs reads the file again just before it writes, so a change the user made by hand in the meantime is kept.
- If the file isn't one JSON object, or exists but can't be read (saved as UTF-16, for example), Prefs never writes
  over it. The panel names the file, and its entries are greyed out until it's fixed or deleted.
- Users can edit the file themselves. A hand edit shows after `yasbc reload`, or the next time Prefs applies a
  change.

## Listing the entries

Make a settings copy of the widget in your config folder, as YASB does for its own widgets, and list your entries in
`items`. Saved as `widgets\OceanPrefs\OceanPrefs.qml`:

```qml
import QtQuick
import "../avodahrwx.prefs" as Addon

Addon.Prefs {
    settings {
        title: qsTr("Ocean")
        tooltip: qsTr("Ocean settings")
        items: [
            { label: qsTr("Corners"), file: "john.ocean", key: "radius", type: "number",
              min: 0, max: 16, step: 2, unit: "px", default: 8 },
        ]
    }
}
```

Then put `OceanPrefs` in a slot of every bar in `config.yaml`. A bar without the widget doesn't hear about changes and
catches up at the next reload.

### Fields

| Field | Needed | Meaning |
| --- | --- | --- |
| `label` | yes | The entry's name in the panel |
| `file` | yes | The id of the addon whose settings file holds the value, such as `john.ocean`. Letters, digits, dots, dashes and underscores |
| `key` | yes | The key in that file |
| `type` | yes | `choice`, `toggle` or `number` |
| `default` | yes | Your addon's own default for the key. Prefs shows it when the file doesn't set the key, and Reset goes back to it |
| `section` | no | Starts a heading above this entry |
| `hint` | no | One line of help under the entry |
| `choices` | for `choice` | The values to pick from |
| `min`, `max`, `step` | for `number` | The slider's range and step |
| `unit` | no | Shown after a number, such as `px` |

Keep `default` the same as the default in your addon. If they differ, Prefs shows one value while the bar uses the
other until the user changes the setting.

An entry that breaks a rule is left out of the panel, and YASB's log says which one and why: a missing field, an
unknown type, a `default` that isn't one of the choices or is outside the number's range, or a second entry with the
same file and key.

### Choices

`choices` is a list of plain values, or of objects with a `value` and an optional `label` and `color`. How the entry
looks depends on them:

- Up to four choices show as a row of buttons.
- More than four show as a dropdown.
- If any choice has a `color`, they all show as colored dots, with the chosen one's name beside the label.

```qml
// Buttons
{ label: qsTr("Density"), file: "john.ocean", key: "density", type: "choice", default: "relaxed",
  choices: [{ value: "relaxed", label: qsTr("Relaxed") }, { value: "compact", label: qsTr("Compact") }] },

// A dropdown: more than four choices. Plain values are their own labels
{ label: qsTr("Language"), file: "john.clock", key: "language", type: "choice", default: "en",
  choices: ["en", "de", "fr", "es", "nl"] },

// Colored dots
{ label: qsTr("Accent"), file: "john.ocean", key: "accent", type: "choice", default: "teal",
  choices: [{ value: "teal", label: qsTr("Teal"), color: "#2aa198" },
            { value: "blue", label: qsTr("Blue"), color: "#4a90d9" }] },
```

A value can be text, a number or `true`/`false`, and the file stores it as that type.

### Toggles and numbers

```qml
// A switch
{ label: qsTr("Weekday"), hint: qsTr("Shown before the date"), file: "john.clock", key: "weekday",
  type: "toggle", default: true },

// A slider, its value shown beside the label
{ section: qsTr("Shape"), label: qsTr("Corners"), file: "john.ocean", key: "radius", type: "number",
  min: 0, max: 16, step: 2, unit: "px", default: 8 },
```

The slider snaps to `step`, counted from `min`.

### Entries that follow the theme

`items` is an ordinary QML binding, so it can compute its list. Catelier colors its accent dots from the flavor in
use, and they change when the user picks another flavor:

```qml
items: {
    const palette = theme["purrlescence"]?.palette ?? {}
    const accents = [["mauve", qsTr("Mauve")], ["blue", qsTr("Blue")], ["green", qsTr("Green")]]
    return [
        { label: qsTr("Accent"), file: "avodahrwx.purrlescence", key: "accent", type: "choice",
          default: "mauve",
          choices: accents.map(([value, label]) => ({ value: value, label: label, color: palette[value] ?? "" })) },
    ]
}
```

Inside `settings`, `theme` is the bar's theme.

## Reading the settings in your addon

Your addon needs three things: read the file when it loads, take each setting from it with a fallback, and, for
changes that show at once, a `reloadSettings()` function with a `settingsFiles` list. This theme has two settings:

```qml
pragma ComponentBehavior: Bound

import QtQuick
import Yasb
import Yasb.Themes

Theme {
    id: ocean

    property string accent: setting("accent", "teal")
    property real radius: setting("radius", 8)

    // The settings file, and the addon ids of the files this theme reads, for Prefs
    property string settingsFile: "%LOCALAPPDATA%\\YASB\\settings\\john.ocean.json"
    readonly property var settingsFiles: ["john.ocean"]
    // The file's text: "" when there's no file
    property string settingsText: readSettingsFile()
    readonly property var userSettings: parseSettings(settingsText)

    // Checking that the file exists first keeps a missing file out of YASB's log
    function readSettingsFile(): string {
        return FileStore.exists(settingsFile) ? FileStore.read(settingsFile) : ""
    }

    // Prefs calls this after it saves the file
    function reloadSettings() {
        settingsText = readSettingsFile()
    }

    // The file's settings as an object; anything that isn't one JSON object counts as none, with a warning
    function parseSettings(text: string): var {
        if (text.trim() === "")
            return {}
        try {
            const parsed = JSON.parse(text)
            if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed))
                return parsed
            console.warn(`Ocean: ${settingsFile} should hold one JSON object, such as { "accent": "blue" }`)
        } catch (error) {
            console.warn(`Ocean: ${settingsFile} isn't valid JSON, so the defaults are used: ${error}`)
        }
        return {}
    }

    // A setting from the file, or the default when the file doesn't set it or sets a value of another type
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

- Each setting's binding calls `setting()`, which reads `userSettings`, which depends on `settingsText`. When
  `reloadSettings()` sets new text, every setting and everything bound to it updates.
- `setting()` keeps the default when the file holds a value of another type, such as `"8"` for a number. Check the
  value itself where it matters, as the accent above falls back to teal for anything but `"blue"`.
- A theme of the user's own that wraps yours can still set `accent: "blue"` in QML. That replaces the binding, so it
  wins over the file.

A layout works the same way: put the same properties and functions in your layout's root (`BarBase`, `Bar` or
`IslandBar`), with your layout's id in `settingsFile` and `settingsFiles`.

### Which addons change at once

After saving, Prefs calls `reloadSettings()` on each bar's theme and layout, where they have it, when their
`settingsFiles` list holds a file it saved. A widget isn't reached: a widget's settings take effect when YASB loads it
again, and Prefs shows **Reload YASB** after an apply that changed a file no theme or layout reads.

A widget can still read its settings file at load with the same code. Use your widget's id in the file name.

## The widget's options

Set these in your copy's `settings`, next to `items`:

| Option | Default | Meaning |
| --- | --- | --- |
| `title` | `"Settings"` | The panel's header |
| `tooltip` | the title | Shown when the pointer rests on the button |
| `items` | `[]` | The entries |
| `settingsFolder` | `%LOCALAPPDATA%\YASB\settings` | Where the settings files are |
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
- **Keys are plain names.** Use keys such as `accent` or `barBorder` in your files. Prefs reads and writes the top
  level of the JSON object only.

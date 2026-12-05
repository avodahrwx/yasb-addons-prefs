# Prefs

A button for the [YASB](https://github.com/amnweb/yasb) bar that opens a short panel of settings, picked by whoever put
your setup together: a theme's flavor and accent, a bar's border, a widget's options. You change them in one place,
without knowing which addon holds which setting or editing any files.

Changes show on the bar as soon as you press **Apply**. If you close the panel with changes you haven't applied, it
asks whether to keep them.

It needs YASB 3.

## Install

```powershell
yasbc addons install https://github.com/avodahrwx/yasb-addons-prefs
```

YASB puts it in `widgets\avodahrwx.prefs` in your config folder.

## Use it

On its own the panel is empty: the entries come from a settings copy of the widget, which lists the settings to show.
A setup made for Prefs, such as [Catelier](https://github.com/avodahrwx/catelier), comes with one. To make your own,
save this as `widgets\MyPrefs\MyPrefs.qml` in your config folder:

```qml
import QtQuick
import "../avodahrwx.prefs" as Addon

Addon.Prefs {
    settings {
        title: qsTr("My setup")
        items: [
            { label: qsTr("Accent"), file: "avodahrwx.purrlescence", key: "accent", type: "choice", default: "mauve",
              choices: [{ value: "mauve", color: "#cba6f7" }, { value: "blue", color: "#89b4fa" }] },
        ]
    }
}
```

Then add `MyPrefs` to a slot on each bar in `config.yaml`.

[AUTHORS.md](AUTHORS.md) covers the rest: every kind of entry, the widget's options, and how to make your own theme,
layout or widget read its settings.

## Where the settings go

Each addon's settings are in `%LOCALAPPDATA%\YASB\settings\<addon id>.json`, outside your config folder, so updates
never touch them. The file holds only what you changed. You can edit it by hand; run `yasbc reload` to see the change.

The widget reads and writes only the settings files its entries name, and runs `yasbc reload` when you press
**Reload YASB**. Nothing is sent anywhere.

## License

MIT

# Prefs

A button for the [YASB](https://github.com/amnweb/yasb) bar that opens one short panel for the settings of your whole
setup: a theme's flavor and accent, a bar's border, a widget's options. You change them in one place, without knowing
which addon holds which setting or editing any files.

The settings come from the addons themselves. Add a widget that supports Prefs to your bar, and its settings show in
the panel with nothing to set up, next to those of your theme and layout. Changes show on the bar as soon as you press
**Apply**. If you close the panel with changes you haven't applied, it asks whether to keep them.

![The Prefs panel in the Catelier setup, with the Purrlescence theme's settings](media/prefs.png)

It needs YASB 3.

## Install

```powershell
yasbc addons install https://github.com/avodahrwx/yasb-addons-prefs
```

YASB puts it in `widgets\avodahrwx.prefs` in your config folder.

## Use it

A setup made for Prefs, such as [Catelier](https://github.com/avodahrwx/catelier), already has it on the bar. To add
it to your own, save this as `widgets\MyPrefs\MyPrefs.qml` in your config folder:

```qml
import QtQuick
import "../avodahrwx.prefs" as Addon

Addon.Prefs {
    settings {
        title: qsTr("My setup")
    }
}
```

Then add `MyPrefs` to a slot on each bar in `config.yaml`. The panel shows the settings of every addon on your bars
that supports Prefs. If none of them do yet, it says there are no settings to show. Most addons that support Prefs
get their settings through it, so keep it on every bar: without it, they run on their defaults.

[AUTHORS.md](AUTHORS.md) covers the rest: how to make your own theme, layout or widget show its settings in the panel,
how to list entries of your own, and the widget's options.

## Where the settings go

Your whole setup's settings are in one file, `%LOCALAPPDATA%\YASB\settings\<setup id>.json`, with a section for each
addon. The setup id is the `id` in your config folder's `manifest.json`, such as `avodahrwx.catelier`, or `config`
when there isn't one. The file sits outside your config folder, so updates never touch it, and holds only what you
changed:

```json
{
  "avodahrwx.purrlescence": { "accent": "blue" }
}
```

You can edit it by hand; run `yasbc reload` to see the change.

The widget reads your config folder's `manifest.json` and reads and writes only that settings file. It runs
`yasbc reload` when you press **Reload YASB**. Nothing is sent anywhere.

## License

MIT

# Prefs

Prefs is a widget for the [YASB](https://github.com/amnweb/yasb) 3 status bar on Windows. It adds a button to your bar
that opens one short panel for the settings of your whole config: your theme's colors, your bar's border, your
widgets' options. You change them in one place, without editing files or knowing which addon a setting belongs to.

![The Prefs panel with a theme's settings: a flavor dropdown, color swatches for the accent, buttons for translucency, a slider for corner size, and buttons for density and border, above Reset to defaults and Apply](.github/media/prefs.png)

The panel above shows the settings of one theme. Each addon on your bar that supports Prefs brings its own settings to
the panel, so when you add such a widget to your bar, its settings appear next to the others with nothing to set up.

This page is for people who use YASB and want Prefs on their bar. To make your own theme, layout or widget show its
settings in the panel, see the [guide for addon authors](AUTHORS.md).

## What Prefs does

- **One panel for everything.** The settings of your theme, layout and widgets appear together, in sections you
  open and close by clicking their headings. The panel remembers which sections are open, even after a restart.
  Each setting is a dropdown, a row of buttons, a set of color swatches, a switch or a slider.
- **You see what you changed.** A setting you changed but haven't applied has its name in bold and in the accent
  color, and each section's heading shows how many of its settings changed.
- **Changes show at once.** When you click **Apply**, Prefs saves your changes and the bar updates without a
  restart.
- **Nothing is lost by accident.** If you click outside the panel or press Escape with changes you haven't applied,
  the panel asks **Apply your changes?** with **Apply** and **Discard**.
- **Updates keep your settings.** Prefs stores them outside YASB's config folder, so installing or updating an addon
  or a whole config never touches them.

## Before you begin

You need:

- YASB 3 or later.
- One or more addons that support Prefs: a theme, layout or widget whose page says so. Without any, the panel opens
  and says **No settings to show**.

## Install Prefs

1. To install the widget from its GitHub repository, run the following command:

   ```powershell
   yasbc addons install https://github.com/avodahrwx/yasb-addons-prefs
   ```

   YASB asks you to confirm, since YASB's developers haven't reviewed addons installed from a link. It puts the
   widget in the `widgets\avodahrwx.prefs` folder of your config folder.

2. In your config folder, create the file `widgets\MyPrefs\MyPrefs.qml` with the following content:

   ```qml
   import QtQuick
   import "../avodahrwx.prefs" as Addon

   Addon.Prefs {
       settings {
           title: qsTr("My config")
       }
   }
   ```

   This is your own copy of the widget, where you set the panel's title. Updating Prefs leaves this file alone.

3. In `config.yaml`, add `MyPrefs` to the widgets of **every** bar. For example, at the end of the right side of a
   bar named `yasb-bar`:

   ```yaml
   bars:
     yasb-bar:
       widgets:
         right:
           - MyPrefs
   ```

   Prefs gives the addons on its bar their settings, so on a bar without it, addons run on their defaults.

4. To load the changes, run the following command:

   ```powershell
   yasbc reload
   ```

Confirm that it works:

1. Find the button with three vertical dots where you put `MyPrefs` on the bar.
2. Click it. The panel opens with your title and the settings of the addons on your bars.
3. Change a setting and click **Apply**. The bar changes at once.

## Where your settings are stored

Prefs keeps the settings of your whole config in one file:

```
%LOCALAPPDATA%\YASB\data\avodahrwx.prefs\CONFIG_ID.json
```

`CONFIG_ID` is the `id` in the `manifest.json` file of your config folder. A config you installed as an addon has
one, such as `john.myconfig`. If your config folder has no `manifest.json`, `CONFIG_ID` is `config`, so the file is
`config.json`.

The file holds a section for each addon, named after the addon's id, with only the settings you changed:

```json
{
  "john.ocean": { "accent": "blue" },
  "john.weather": { "units": "imperial" }
}
```

When a setting goes back to its default, Prefs removes it from the file. Prefs creates the folder and the file the
first time you apply a change.

Earlier versions of Prefs kept the file in `%LOCALAPPDATA%\YASB\settings`. The first time this version runs,
it copies your file from there to the data folder and leaves the old one where it was.

### Edit the file by hand

To change your settings in a text editor:

1. Open `%LOCALAPPDATA%\YASB\data\avodahrwx.prefs\CONFIG_ID.json`.
2. Change the values in an addon's section. Keep the file one JSON object.
3. Save the file and close it in the editor.
4. Run `yasbc reload`.

An addon that follows the [guide for addon authors](AUTHORS.md) uses its default for a value it doesn't accept,
such as a word it doesn't know.

Which sections of the panel are open is kept apart from your settings, in
`sections.json` in the same folder. Delete it to close them all.

## Troubleshooting

**The panel says "Couldn't save" after you click Apply.**
Another program has the settings file open, which stops Windows from replacing it. Close the file in your editor,
then click **Apply** again.

**The panel greys out settings and says to fix or delete the file.**
The settings file isn't valid JSON, or an addon's section in it isn't a JSON object. Fix the file in a text editor,
or delete it to go back to all defaults. Prefs never writes over a file it can't read, so your edits stay until you
decide.

**The panel says "Some changes show after a reload".**
An addon on your bar takes its settings only when it loads. Click **Reload YASB**.

**The panel says "No settings to show".**
None of the addons on your bars supports Prefs. Check each addon's page, or ask its author to support Prefs; the
[guide for addon authors](AUTHORS.md) explains how.

**A bar ignores your settings.**
Make sure `MyPrefs` is in that bar's widgets in `config.yaml`, then run `yasbc reload`.

## Privacy

Prefs reads the `manifest.json` file in your config folder, and reads and writes only your config's settings file. It
runs `yasbc reload` only when you click **Reload YASB**. It sends nothing over the network.

## What's next

- To change the panel's title, icon, width or colors, see
  [The widget's options](AUTHORS.md#the-widgets-options).
- To show settings of your own choosing first, see [List entries of your own](AUTHORS.md#list-entries-of-your-own).
- To make your own addon show its settings in the panel, see the [guide for addon authors](AUTHORS.md).

## More for YASB

- [YASB](https://github.com/amnweb/yasb): the status bar for Windows that these addons run on.
- [yasb-addons](https://github.com/amnweb/yasb-addons): the official collection of YASB addons.

### My Custom Themes & Addons

- [Catelier](https://github.com/avodahrwx/catelier): a Catppuccin bar for YASB 3, with its Purrlescence theme, Taboret
  layout and widgets for komorebi and GlazeWM. It comes with Prefs, Displays, Drives and Tasks.
- [Displays](https://github.com/avodahrwx/yasb-addons-displays): switch between Extended, Mirrored and one monitor
  alone, and set each monitor's brightness and contrast.
- [Drives](https://github.com/avodahrwx/yasb-addons-drives): how full your drives are and how healthy each disk is.
- [Tasks](https://github.com/avodahrwx/yasb-addons-tasks): your TickTick or Todoist tasks on the bar.

## License

MIT. See [LICENSE](LICENSE).

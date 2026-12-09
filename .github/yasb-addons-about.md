A button for the bar that opens one short panel for the settings of your whole config: a theme's flavor and accent, a bar border, a widget's options. You don't need to know which addon holds which setting, or edit any files.

**Prefs needs other addons to work with.** The panel shows the settings of the addons on your bars that support Prefs, such as [Displays](https://github.com/avodahrwx/yasb-addons-displays), [Tasks](https://github.com/avodahrwx/yasb-addons-tasks) and the Purrlescence theme in [Catelier](https://github.com/avodahrwx/catelier). With none of them, it says **No settings to show**.

To use it, add `avodahrwx.prefs` to the widgets of **every** bar in `config.yaml`, then run `yasbc reload`. Addons get their settings through Prefs, so on a bar without it they use their defaults.

**Apply** shows a change at once wherever the addon supports it; for the rest the panel offers a button that reloads YASB. Closing the panel with changes you haven't applied asks whether to apply or discard them. Your settings are kept in Prefs' data folder, `%LOCALAPPDATA%\YASB\data\avodahrwx.prefs`, so updates never touch them.

To make your own theme, layout or widget show its settings in the panel, or to change the panel's title and look, see [Prefs for developers](https://github.com/avodahrwx/yasb-addons-prefs/blob/main/DEVELOPERS.md).

The widget reads your config folder's manifest.json, reads and writes only its own settings files, and runs `yasbc reload` when you press Reload YASB. Nothing is sent anywhere.

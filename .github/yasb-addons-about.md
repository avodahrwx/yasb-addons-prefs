Prefs is a widget for your [YASB](https://github.com/amnweb/yasb) 3 status bar. Its button opens one short panel with the settings of your whole config, such as your theme's colors, your bar's border and your widgets' options. You change them in one place, without editing files or knowing which addon a setting belongs to.

**Prefs needs other addons to work with.** The panel shows the settings of the addons on your bars that support Prefs, such as [Displays](https://github.com/avodahrwx/yasb-addons-displays), [Drives](https://github.com/avodahrwx/yasb-addons-drives), [Tasks](https://github.com/avodahrwx/yasb-addons-tasks) and the Purrlescence theme in [Catelier](https://github.com/avodahrwx/catelier). With none of them, it says **No settings to show**.

To use it, add `avodahrwx.prefs` to the widgets of **every** bar in `config.yaml`, then run `yasbc reload`. Addons get their settings through Prefs, so on a bar without it they use their defaults.

**Apply** shows a change at once wherever the addon supports it; for the rest, the panel offers a button that reloads YASB. If you close the panel with changes you haven't applied, it asks whether to apply or discard them. Your settings are kept in Prefs' data folder, `%LOCALAPPDATA%\YASB\data\avodahrwx.prefs`, so updates never touch them.

To show the settings of your own theme, layout or widget in the panel, see [Prefs for developers](https://github.com/avodahrwx/yasb-addons-prefs/blob/main/DEVELOPERS.md).

The widget reads your config folder's manifest.json, reads and writes only its own settings files, and runs `yasbc reload` when you press Reload YASB. Nothing is sent anywhere.

A button for the bar that opens one short panel for the settings of your whole config: a theme's flavor and accent, a bar border, a widget's options. You don't need to know which addon holds which setting, or edit any files.

The entries come from the addons on your bars. A theme, layout or widget that supports Prefs offers its own settings, so adding one to your bar adds its settings to the panel with nothing to set up. A config's author can also list entries of their own to show first.

All the settings go in one file for the whole config, `<config id>.json` in Prefs' data folder, `%LOCALAPPDATA%\YASB\data\avodahrwx.prefs`, with a section for each addon. Updates never touch it. **Apply** shows a change at once wherever the addon supports it; for the rest the panel offers a button that reloads YASB. Closing the panel with changes you haven't applied asks whether to apply or discard them. Put the widget on every bar: addons that support Prefs get their settings through it, and run on their defaults on a bar without it.

AUTHORS.md shows addon authors how to support Prefs, with complete examples.

The widget reads your config folder's manifest.json and reads and writes only the config's settings file, and runs `yasbc reload` when you press Reload YASB. Nothing is sent anywhere.

A button for the bar that opens a short list of settings, picked by whoever put the setup together: a theme's flavor and accent, a bar border, a widget's options. You don't need to know which addon holds which setting, or edit any files.

Each entry changes one setting in an addon's settings file in `%LOCALAPPDATA%\YASB\settings`, which updates never touch. **Apply** shows a change at once on every bar where the theme or layout supports it, through a `reloadSettings()` function; for other addons the panel offers a button that reloads YASB. Closing the panel with changes you haven't applied asks whether to apply or discard them. A bar without the widget catches up at the next reload, so put the widget on every bar.

You list the entries in a settings copy of the widget: choices (as buttons, a dropdown or color swatches), on and off switches, and sliders for numbers. AUTHORS.md has every field, with examples.

The widget reads and writes only the settings files its entries name, and runs `yasbc reload` when you press Reload YASB. Nothing is sent anywhere.

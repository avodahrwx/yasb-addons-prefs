# Settings for YASB 3 addons: a proposal

This document is for YASB's maintainers and for anyone who writes or ships YASB 3 addons. It asks for one small
addition to YASB, a way for QML to know when a file changes, and shows that settings can otherwise stay in addons'
hands. It then sketches what YASB could add later, only if it wants a settings panel of its own.

Prefs is the working prototype. Everything described as "Prefs does" below runs today, built on `FileStore` with
nothing else from YASB; everything described as "YASB would" is a proposal.

## Summary

Addons can already keep their settings in a file of their own with `FileStore`. Prefs does this for a whole config:
one settings file outside the config folder, a section per addon, and a panel that edits it. The one thing an addon
can't do from QML is find out that a file changed, so every settings scheme needs workarounds to apply a change.

In order of size, each step useful without the next:

1. **Watching files (the request).** A `FileWatcher` type, or a changed signal on `FileStore`, that tells QML when a
   file changes on disk. This is the only part that needs YASB's core.
2. **Conventions, not rules.** Where settings files go and how they're laid out stays up to each author. Prefs'
   layout is described below as one convention that addons can follow if they want to share a panel.
3. **Later, if wanted: a schema and a panel.** A way for addons to describe their settings so YASB, or a tool, can
   build a settings panel. This is a real commitment for YASB, and only worth it if YASB wants a unified panel.

## How settings work in YASB 3 today

These are the ways a user changes a setting today:

- **A built-in widget.** Its options live in a `component Settings` block in its QML. To change one, the user runs
  `yasbc addons install Clock`, which writes a copy of the Clock's options into the config folder, and edits that
  QML. When a YASB update ships a new version of the widget, YASB uses the built-in widget instead, shows an alert
  that the copy is out of date, and the user runs `yasbc addons update Clock` to bring the copy up to date.
- **A theme.** The user writes a theme of their own that wraps the theme and sets its properties in QML.
- **An addon from yasb-addons.** `yasbc addons install` writes settings copies only for YASB's own widgets, so the
  user either edits the addon's own files or writes a widget of their own that wraps it and sets its options. An
  addon update replaces the addon's folder, so edits made in it are lost; a wrapper in its own folder is kept.
- **A whole config.** Installing a config addon replaces the whole config folder, after YASB saves the old one as a
  ZIP file. Settings the user made in QML inside it have to be carried over by hand.
- **Data an addon keeps for itself.** `FileStore` reads and writes files anywhere. A `DataFolder` gives each addon a
  folder of its own in `%LOCALAPPDATA%\YASB\data`, which updates never touch. Neither has a way to tell a widget
  that a file changed.

## Step 1: watching files

### What Prefs has to do without it

Prefs saves the settings file, and then each addon has to read it again. Without a change signal, Prefs makes that
happen by hand:

- After **Apply**, Prefs calls each addon's `reloadSettings()`, or sets its `userSettings`, on every bar, through a
  singleton shared by its copies on each bar. Every addon that takes part has to implement one of the two.
- An addon that reads the file but isn't on a bar, or doesn't take part, never hears about the change. Prefs can only
  tell the user that some changes show after a reload, and offer a **Reload YASB** button.
- A hand edit to the settings file does nothing until YASB restarts.
- Two tools that edit the same file can't see each other's changes.

### What YASB would add

A type in `import Yasb` that watches one file:

```qml
FileWatcher {
    path: "%LOCALAPPDATA%\\YASB\\data\\avodahrwx.prefs\\john.myconfig.json"
    onChanged: settings.reload()
}
```

Or the same as a signal on `FileStore`, such as `FileStore.watch(path)` with `FileStore.fileChanged(path)`. Either
shape works. What matters is the behaviour:

- **Paths as `FileStore` takes them,** with `%NAME%` variables, `~` and paths relative to the config folder, so the
  two types agree on what a path means.
- **A file that doesn't exist yet,** such as a settings file before its first save. The signal fires when it's
  created.
- **Writes that replace the file.** Safe writers save to a temporary file and rename it over the old one. Watching the
  folder and filtering by name keeps the watch alive through that.
- **One signal per change.** Windows reports several events for one save, so they're merged over a short delay, such
  as 100 ms.
- **Windows' change events, no polling,** as YASB's config watcher already does.

### What it unlocks

With a watcher, each addon watches its own settings file and reloads itself. For Prefs, and any scheme like it:

- `reloadSettings()`, the shared singleton's announcements and the **Reload YASB** prompt can all go. Prefs only
  writes the file.
- Hand edits, a script, or a second tool all apply at once.
- An addon needs nothing from Prefs to take part, beyond reading its own file.

## Step 2: conventions, not rules

YASB doesn't need to decide where settings files go or what's in them. An addon author can use any file and format.
Addons that want to share one panel need to agree, though, and Prefs uses this layout:

- **One file per config:** `CONFIG_ID.json` in Prefs' data folder, `%LOCALAPPDATA%\YASB\data\avodahrwx.prefs`, where `CONFIG_ID` is the `id` in the config
  folder's `manifest.json`, or `config` when there is none. Outside the config folder, addon and config updates can
  replace their files freely.
- **A section per addon,** named after the addon's id, holding only values that differ from the defaults:

  ```json
  {
    "john.ocean": { "accent": "blue" },
    "john.weather": { "units": "imperial" }
  }
  ```

- **Safe writes.** A write goes to a temporary file that replaces the settings file, and nothing writes over a file
  that isn't one JSON object.

[Prefs' guide for addon authors](../AUTHORS.md) describes the rest of the convention: how an addon names its section,
lists its entries for the panel and reads its values.

If several schemes like this appear, a thin `SettingsFile` type could wrap `FileStore` and a watcher for them: find a
file by name, read one section, and signal when it changes. That's a convenience, and nothing in step 1 depends on it.

## Step 3, only if wanted: a schema and a panel

This step is for a settings panel built into YASB, covering built-in widgets and addons alike. It's the larger
commitment: a format to maintain, checks in the tools and a panel to keep working. Steps 1 and 2 stand without it.

### A schema per addon

An addon would describe its settings in `settings.schema.json` beside its QML. JSON Schema is the natural format,
since editors and validators already understand it, with a small `x-yasb` object for what only a panel needs:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "Weather",
  "type": "object",
  "properties": {
    "units": {
      "title": "Units",
      "type": "string",
      "enum": ["metric", "imperial"],
      "default": "metric",
      "x-yasb": { "labels": { "metric": "Celsius", "imperial": "Fahrenheit" } }
    },
    "updateInterval": {
      "title": "Update every",
      "type": "integer",
      "minimum": 5,
      "maximum": 120,
      "multipleOf": 5,
      "default": 30,
      "x-yasb": { "unit": "min" }
    }
  }
}
```

Every field of a Prefs entry has a place in it: `label` is `title`, `hint` is `description`, a toggle is a boolean, a
number's range is `minimum`, `maximum` and `multipleOf`, choices are an `enum`, and `section` is `x-yasb.group`.

A schema in a file can be read without running QML. `check.py` and the yasb-addons bot could check it, the Addons
window could show an addon's settings before it's installed, and editors could check a hand-edited settings file.
YASB 2 had this for every widget: its `schema.json`, built from the pydantic models that check `config.yaml`. Widget
options moved into QML in YASB 3, and nothing describes them outside the widget's code any more.

### Values reaching the addon

YASB would apply a section by name: each key sets the property of the same name on a widget's `settings` object, or
on a theme's or layout's root. Built-in widgets already keep their options in `component Settings`, so each would
become configurable from the file once it has a schema, with no change to its QML. Prefs measured the timing on a real
bar: values handed over right after the bar is built show from the first frame.

### The panel

With schemas, YASB could build a panel for a config: the theme, the layout and every widget on the bars, grouped by
addon, with **Apply** and **Reset to defaults**, opened from the tray menu or the Addons window. Prefs shows what such
a panel has to handle: the config's author choosing which settings come first, asking to apply or discard on close,
and never writing over a file it couldn't read.

## Open questions

- **Precedence.** When a settings copy sets an option in QML and a settings file sets it too, which wins? In Prefs
  today, a theme that wraps another and sets a property in QML wins, since that replaces the property's binding.
- **Per-bar or per-instance settings.** One section per addon gives the same settings on every bar. Some configs want
  a widget configured differently on two bars, or two copies of a widget with different options.
- **Values that depend on other settings,** such as accent swatches coloured from the palette in use. A static schema
  can't express them; QML can.
- **Translations.** QML labels use `qsTr`. A JSON schema would need another way to carry translated titles.
- **Secrets.** Tokens and passwords belong in `.env` and the `Environment` type, never in a settings file a panel
  shows.

## Prior work

- **[Prefs](https://github.com/avodahrwx/yasb-addons-prefs),** the prototype: the settings file, the sections, the
  panel and the hand-over of values to addons, running on YASB 3 today with `FileStore` alone.
- **YASB 2's `schema.json`,** which described every widget's options while they lived in `config.yaml`.
- **[yasb-gui](https://github.com/amnweb/yasb-gui),** a WinUI 3 app for editing `config.yaml` without YAML, now
  archived.

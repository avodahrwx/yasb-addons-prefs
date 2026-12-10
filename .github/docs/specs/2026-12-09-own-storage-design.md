# Spec: addons that keep their own settings, and PrefsReader

Date: 2026-12-09. Status: built, 2026-12-09.

## The problem

Prefs assumes it owns every value the panel edits: it shows them from its settings file and saves them there. That
leaves two gaps.

1. **An addon that already stores its settings can't take part.** If it points `prefsValues` at its own storage, the
   panel shows and saves values in Prefs' file, which the addon never reads, so Apply does nothing. Its only way in is
   to move its users' settings into Prefs' file, and to move them back if it later drops Prefs.
2. **The simplest way to support Prefs is the least resilient.** An addon that takes its values from Prefs through a
   writable `prefsValues` runs on its defaults on any bar without Prefs, and for good if the user removes Prefs.
   Reading the file itself avoids that, but costs about 25 lines that every author copies.

## Goals

- An addon can keep its own storage, in any format, and use the panel only as an editor.
- An author can add or drop Prefs support at any time, in either direction, without losing a user's settings.
- The resilient way, reading Prefs' file yourself, is as short as the simple one.
- Nothing that works today changes. Every addition is optional, so this can ship as Prefs version 2 or before the
  first submission.

Not goals: a `prefsFile: path` property for Prefs to edit an addon's file directly (`prefsSave()` covers it, and it
can be added later without breaking anything), and anything that needs YASB to change.

## Three ways to take part

An addon declares `prefsId`, as now. Prefs then treats it one way only, checking in this order:

| The addon has | Who stores the values | Prefs, when the bar starts | Prefs, on Apply | Without Prefs on the bar |
| --- | --- | --- | --- | --- |
| `prefsSave(changes)` | The addon | Nothing | Calls `prefsSave()` with the changes | Keeps its settings |
| `prefsReload()` | Prefs' file, read by the addon | Nothing | Writes the file, calls `prefsReload()` | Keeps its settings |
| A writable `prefsValues` | Prefs' file, handed over by Prefs | Sets `prefsValues` | Writes the file, sets `prefsValues` | Runs on its defaults |

The second and third rows are today's behaviour. The first is new.

## `prefsSave()`: the addon stores

```qml
// The values the panel shows. The addon keeps it up to date from its own storage. May be read-only
readonly property var prefsValues: store.values

// Prefs calls this on Apply with only the keys that changed, each with its new value. Return true once they're
// saved, and prefsValues shows them; false if they couldn't be
function prefsSave(changes: var): bool {
    return store.save(changes)
}
```

### Behaviour

- **Showing values.** When the panel opens, and again after each Apply, Prefs asks every bar for its addons' offers.
  An addon with `prefsSave()` sends a copy of its `prefsValues` with its offer. The panel shows those values instead
  of the file's. Prefs collects them even with `gather: false`, so a config author's own entries for such an addon
  show its real values too.
- **Saving.** On Apply, Prefs splits the pending changes by addon, as now. Each self-storing addon's changes go to
  its `prefsSave()`. Everything else goes into the settings file, as today. Prefs never writes a self-storing addon's
  values into its own file.
- **Once per addon.** An addon on several bars is saved once, through the first copy Prefs finds. Updating its other
  copies is up to the addon, usually through a singleton that holds its settings for every bar, which YASB's own
  guide recommends for data every bar shows.
- **Only changed keys.** `changes` holds only the keys the user changed in this Apply, so a change the addon's own
  popup made in the meantime isn't overwritten. **Reset to defaults** passes each default as an ordinary value. The
  addon may store it or drop the key; Prefs doesn't care which.
- **The values arrive right away.** `prefsSave()` runs during Apply, so it also acts as the change signal. The panel
  then collects the offers again, so entries that follow a setting, such as swatches, update.
- **A failed save.** If `prefsSave()` returns false or throws, that addon's changes stay pending and the footer
  names it: `Couldn't save Weather's settings`. Other addons' changes are saved as usual, so one broken addon doesn't
  block the rest.
- **Unreadable storage.** If `prefsValues` isn't a JSON-style object, Prefs greys out the addon's entries and says
  `Weather's settings can't be read`, the same way it treats a broken section of its own file.
- **Not on any bar.** A config author's entry for an addon that isn't on any bar has no `prefsSave()` to call. Prefs
  stores it in the file, as today. The addon finds it there if it later reads the file, and otherwise ignores it.
- **Both functions.** An addon with both `prefsSave()` and `prefsReload()` is treated as self-storing. `prefsReload()`
  isn't called for it.
- **Leftovers in the file.** A section in Prefs' file for an addon that now stores its own values is left alone.
  Prefs neither reads nor deletes it, so an addon can still import it once (see the recipes below).

### What changes in Prefs

- `prefs-logic.js`: a function that splits the changes into the file's sections and the self-storing addons' changes,
  and tests for it. `savedValue()` takes its values from a self-storing addon's offer when there is one.
- `PrefsBus.qml`: offers carry `owner: true` and a `values` copy. A new `save(addon, changes)` asks the copies on each
  bar, stops at the first one with that addon, and returns whether it saved.
- `Prefs.qml`: `apply()` routes the changes as above and keeps failed ones pending. `deliver()` and `deliverAll()`
  skip self-storing addons.

## `PrefsReader.qml`: reading Prefs' file in one line

A small QML file in the Prefs repository that authors copy into their own addon's folder. It's MIT, has no imports
from Prefs and doesn't need Prefs installed, so the addon works the same with or without it.

```qml
PrefsReader {
    id: stored
    addon: "john.weather"
}

readonly property var prefsValues: stored.values
function prefsReload() { stored.reload() }
```

### Its interface

| Member | Description |
| --- | --- |
| `addon: string` | The addon id whose section to read. Required. |
| `values: var`, read-only | The section's values, or `{}` when the file, the section or the JSON is missing or broken. |
| `ok: bool`, read-only | False when the file or the section exists but is broken. |
| `reload()` | Reads the file again. |
| `file: string` | The file it reads. Set it only to read another file, such as in a test. |

It finds the config id the same way Prefs does: `manifest.json` in the config folder, else `config`. It reads
`%LOCALAPPDATA%\YASB\data\avodahrwx.prefs\<config id>.json` with `FileStore`, and warns in YASB's log when the file
is broken. A comment at the top carries a version number, so an author can tell which copy they have.

If YASB adds the requests in the proposal (a file watcher, another addon's data folder, the config id), only this
file changes. Authors copy the new version, and their own code stays the same.

### Where it lives

`PrefsReader.qml` at the top of the repository, next to `Prefs.qml`, and not listed in `qmldir`. It ships inside the
Prefs addon too, which does no harm, and the repository link is the one place to copy it from.

DEVELOPERS.md's Ocean example then uses it, which drops its `readSettings()` and `setting()` functions from the
guide. Values still need checking, so the example keeps a one-line check per setting.

## Recipes for switching

DEVELOPERS.md gets a short section, "Change how your addon stores its settings":

- **You store your own settings and want Prefs.** Add `prefsId`, `prefsItems`, a `prefsValues` that reads your
  storage, and `prefsSave()`. No settings move.
- **You use Prefs and want to drop it.** If you read the file, through `PrefsReader` or your own code, keep reading
  it and remove `prefsItems`; your users keep their settings. If Prefs hands you the values, switch to `PrefsReader`
  first.
- **You used Prefs' file and now want your own storage.** When your own file doesn't exist yet, copy your section
  from Prefs' file into it once with `PrefsReader`, then add `prefsSave()`.
- **You had your own storage and now want Prefs' file.** Read your old file as a fallback until the user has saved
  once: `stored.values.units ?? old.units ?? "metric"`.
- **A whole config with its own settings file.** Its theme or layout implements `prefsSave()`, like any addon.

## Tests

- `prefs-logic.test.js`: splitting changes between the file and self-storing addons; values from an offer winning
  over the file's; a self-storing addon whose `prefsValues` isn't an object.
- `.tests/examples`: a third example widget that keeps its own JSON file in its data folder and implements
  `prefsSave()`, run the way the Ocean and Weather examples are: values shown from its storage, a save that writes
  only the changed keys, a failed save that stays pending.
- A `PrefsReader` test: values from a good file, `{}` and `ok: false` from a broken one, `reload()` after the file
  changes, and the config id from a manifest.

## Docs

- DEVELOPERS.md: the three-way table up front in "Support Prefs in your addon". `PrefsReader` becomes the first
  example, as the way to choose unless you already store your settings. Then `prefsSave()`, then the hand-over as the
  shortest option, with its catch stated. Then the recipes.
- The diagram in "Where Prefs fits" gains the `prefsSave()` path.
- The proposal: `PrefsReader` is where a YASB file watcher would plug in, so one sentence there.
- README: nothing changes for users.

## Our own addons

- **Displays and Tasks** take their values from Prefs through a writable `prefsValues`, so on a bar without Prefs
  they run on their defaults. Both switch to `PrefsReader`, which also tests it on real addons.
- **Purrlescence** already reads the file itself, with its own code. It can switch to `PrefsReader` too, which keeps
  one copy of that code instead of two.
- Catelier's copies are synced afterwards, as usual.

## Decisions

1. The first submission waits for this, so it shows `PrefsReader` as the recommended way.
2. The names stay `PrefsReader` and `prefsSave`.

## Testing as built

- `.tests/prefs-widget.test.js` runs the Prefs widget itself on a stand-in bar with all three examples: an Apply that
  saves Clock through `prefsSave()`, Weather by hand-over and Ocean through `PrefsReader`; a failed `prefsSave()`; a
  broken own file; a broken settings file; and an old section left in the file.
- Building it caught a bug: `apply()` read the file again only after announcing the save, so a hand-over addon got the
  old values. It now reads the file before announcing.

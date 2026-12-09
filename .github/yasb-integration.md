# Settings shared between addons: three small requests for YASB 3

This is for YASB's maintainers. It asks for three small additions to `FileStore` and `DataFolder` that would let
addons share a settings file cleanly. None of them is a settings system: YASB would still not decide where settings
go or what they look like.

[Prefs](https://github.com/avodahrwx/yasb-addons-prefs) is the reason for asking. It keeps the settings of a whole
config in one file in its data folder, with a section per addon, and edits that file from a panel on the bar. It runs
today on `DataFolder` and `FileStore` alone. [DEVELOPERS.md](../DEVELOPERS.md) describes how it fits in with the way
YASB 3 keeps settings.

## The problem

An addon that supports Prefs can get its settings in one of two ways, and each has a gap.

**Prefs hands them over.** The Prefs widget finds the addons on its bar and sets their `userSettings` when the bar
starts and after each Apply. An addon on a bar without Prefs, or in a config whose user took Prefs off the bars,
runs on its defaults even though the file still holds the user's choices. Prefs also has to announce each Apply to
its copies on the other bars, through a shared singleton.

**The addon reads the file itself.** Its settings then apply on every bar. But each such addon carries about 25
lines of code that YASB could make unnecessary:

```qml
function readSettings(): var {
    // 1. Find the config's id, which YASB already knows, by parsing manifest.json again
    let configId = "config"
    if (FileStore.exists("manifest.json")) {
        try {
            const manifest = JSON.parse(FileStore.read("manifest.json"))
            if (typeof manifest?.id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(manifest.id))
                configId = manifest.id
        } catch (error) {}
    }
    // 2. Hard-code where YASB keeps another addon's data folder
    const file = "%LOCALAPPDATA%\\YASB\\data\\avodahrwx.prefs\\" + configId + ".json"
    // 3. Read and parse the section
    ...
}
// 4. Wait for Prefs to call this after an Apply. A hand edit shows only after yasbc reload
function reloadSettings() {
    userSettings = readSettings()
}
```

Steps 1 and 2 copy what `file_store.py` already does in `_config_id()` and `_data_folder()`, and break if YASB
changes how data folders are laid out. Step 4 exists only because QML can't tell when a file changed.

## What YASB could add

Each request stands on its own. The first is the one that matters most.

### 1. Tell QML when a file changes

A type in `import Yasb` that watches one file:

```qml
FileWatcher {
    path: settingsFile
    onChanged: root.userSettings = root.readSettings()
}
```

Or the same as a signal on `FileStore`, such as `FileStore.watch(path)` with `FileStore.fileChanged(path)`. Either
shape works, as long as it behaves this way:

- **It takes paths as `FileStore` does,** with `%NAME%` variables, `~` and paths relative to the config folder.
- **It watches a file that doesn't exist yet,** and signals when it's created. A settings file appears only after
  the first save.
- **It survives a file being replaced.** `FileStore.write()` writes a temporary file and renames it over the old one,
  which ends a plain watch on the file. Watching the folder and filtering by name keeps it alive.
- **It signals once per save.** Windows reports several events for one save, so they're merged over a short delay,
  such as 100 ms.
- **It uses Windows' change events, not polling.** YASB already uses `QFileSystemWatcher` for the apps list.

This removes `reloadSettings()`, Prefs' announcements between bars and its **Reload YASB** prompt. Each addon watches its own
file, so a change from the panel, a hand edit or a script applies at once, on every bar. It isn't specific to
settings either: any addon whose data another program or widget writes, such as a token file, needs the same.

### 2. Name another addon's data folder

`DataFolder` today gives only the folder of the file that declares it. An optional id would give another addon's:

```qml
readonly property DataFolder prefsFolder: DataFolder { addon: "avodahrwx.prefs" }
```

`FileStore` can already read any path, so this grants nothing new. It lets YASB keep the layout of
`%LOCALAPPDATA%\YASB\data` to itself, instead of every addon that shares files hard-coding it.

### 3. Give QML the config's id

YASB reads the id from the config folder's `manifest.json` to name data folders. A read-only property, such as
`FileStore.configId`, would give QML the same value, with `""` for a config without an id. Addons that keep data per
config would then all agree on it, without each parsing the manifest.

## With all three

The 25 lines above become:

```qml
readonly property DataFolder prefsFolder: DataFolder { addon: "avodahrwx.prefs" }
readonly property string settingsFile: prefsFolder.file((FileStore.configId || "config") + ".json")
property var userSettings: readSection()

function readSection(): var {
    try {
        const section = JSON.parse(FileStore.read(settingsFile) || "{}")[settingsId]
        return section !== null && typeof section === "object" && !Array.isArray(section) ? section : {}
    } catch (error) {
        return {}
    }
}

FileWatcher {
    path: root.settingsFile
    onChanged: root.userSettings = root.readSection()
}
```

Prefs would then only write the file. It would stop handing values to addons and announcing saves between bars,
and its reload prompt would go. An addon would need nothing from Prefs except the file's name, and would work the same on a bar
with or without it.

## Not asked for

An earlier version of this proposal also sketched a settings schema per addon and a settings panel built into YASB.
Prefs shows a panel works fine as an addon, and its entries are declared in QML, so they can do things a static
schema can't, such as accent swatches that follow the palette in use. None of that needs YASB's core.

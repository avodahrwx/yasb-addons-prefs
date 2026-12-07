pragma ComponentBehavior: Bound

import QtQuick
import Yasb
import Yasb.Themes

// A theme ready for Prefs, with two settings: its accent and its corners. It reads them from its section,
// "john.ocean", of the config's settings file, and offers them to the Prefs panel
Theme {
    id: ocean

    property string accent: setting("accent", "teal")
    property real radius: setting("radius", 8)

    // The name of this theme's section in the config's settings file
    readonly property string settingsId: "john.ocean"
    // This theme's settings: read when the theme loads, and again by reloadSettings()
    property var userSettings: readSettings()

    // The settings as the Prefs panel shows them, under this title
    readonly property string prefsTitle: "Ocean"
    readonly property var prefsItems: [
        { label: qsTr("Accent"), key: "accent", type: "choice", default: "teal",
          choices: [{ value: "teal", label: qsTr("Teal"), color: "#2aa198" },
                    { value: "blue", label: qsTr("Blue"), color: "#4a90d9" }] },
        { label: qsTr("Corners"), key: "radius", type: "number", min: 0, max: 16, step: 2, unit: "px", default: 8 },
    ]

    // This theme's section of the config's settings file, <config id>.json in Prefs' data folder. The config id is
    // the id in the config folder's manifest.json, or "config" without one. No file, no section or a broken file is no
    // settings
    function readSettings(): var {
        let configId = "config"
        if (FileStore.exists("manifest.json")) {
            try {
                const manifest = JSON.parse(FileStore.read("manifest.json"))
                if (typeof manifest?.id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(manifest.id))
                    configId = manifest.id
            } catch (error) {
                // A broken manifest leaves the config id as "config"
            }
        }
        const file = "%LOCALAPPDATA%\\YASB\\data\\avodahrwx.prefs\\" + configId + ".json"
        if (!FileStore.exists(file))
            return {}
        try {
            const section = JSON.parse(FileStore.read(file))?.[settingsId]
            return section !== null && typeof section === "object" && !Array.isArray(section) ? section : {}
        } catch (error) {
            console.warn(`Ocean: ${file} isn't valid JSON, so the defaults are used: ${error}`)
            return {}
        }
    }

    // Prefs calls this after it saves the file
    function reloadSettings() {
        userSettings = readSettings()
    }

    // A setting from the section, or the default when it isn't set or has a value of another type
    function setting(name: string, fallback: var): var {
        const value = userSettings[name]
        return typeof value === typeof fallback ? value : fallback
    }

    colors {
        accent: ocean.accent === "blue" ? "#4a90d9" : "#2aa198"
    }

    popup {
        radius: ocean.radius
    }

    menu {
        radius: ocean.radius
    }
}

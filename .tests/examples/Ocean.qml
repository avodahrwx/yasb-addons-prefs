pragma ComponentBehavior: Bound

import QtQuick
import Yasb
import Yasb.Themes

// A theme with two settings the Prefs panel can change: its accent and its corners. They're read from
// %LOCALAPPDATA%\YASB\settings\john.ocean.json when the theme loads, and again when Prefs calls reloadSettings()
Theme {
    id: ocean

    property string accent: setting("accent", "teal")
    property real radius: setting("radius", 8)

    // The settings file, and the addon ids of the files this theme reads, for Prefs
    property string settingsFile: "%LOCALAPPDATA%\\YASB\\settings\\john.ocean.json"
    readonly property var settingsFiles: ["john.ocean"]
    // The file's text: "" when there's no file
    property string settingsText: readSettingsFile()
    readonly property var userSettings: parseSettings(settingsText)

    // Checking that the file exists first keeps a missing file out of YASB's log
    function readSettingsFile(): string {
        return FileStore.exists(settingsFile) ? FileStore.read(settingsFile) : ""
    }

    // Prefs calls this after it saves the file
    function reloadSettings() {
        settingsText = readSettingsFile()
    }

    // The file's settings as an object; anything that isn't one JSON object counts as none, with a warning
    function parseSettings(text: string): var {
        if (text.trim() === "")
            return {}
        try {
            const parsed = JSON.parse(text)
            if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed))
                return parsed
            console.warn(`Ocean: ${settingsFile} should hold one JSON object, such as { "accent": "blue" }`)
        } catch (error) {
            console.warn(`Ocean: ${settingsFile} isn't valid JSON, so the defaults are used: ${error}`)
        }
        return {}
    }

    // A setting from the file, or the default when the file doesn't set it or sets a value of another type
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

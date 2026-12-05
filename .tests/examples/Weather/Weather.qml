pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls
import Yasb
import Yasb.Bar

// A widget ready for Prefs, with one setting: the units it shows the temperature in. It reads it from its section,
// "john.weather", of the setup's settings file, and offers it to the Prefs panel
Item {
    id: root

    required property BarBase bar

    // The name of this widget's section in the setup's settings file
    readonly property string settingsId: "john.weather"
    // This widget's settings: read when the widget loads, and again by reloadSettings()
    property var userSettings: readSettings()
    readonly property string units: setting("units", "metric")

    // The settings as the Prefs panel shows them, under this title
    readonly property string prefsTitle: "Weather"
    readonly property var prefsItems: [
        { label: qsTr("Units"), key: "units", type: "choice", default: "metric",
          choices: [{ value: "metric", label: qsTr("Celsius") }, { value: "imperial", label: qsTr("Fahrenheit") }] },
    ]

    // This widget's section of %LOCALAPPDATA%\YASB\settings\<setup id>.json. The setup id is the id in the config
    // folder's manifest.json, or "config" without one. No file, no section or a broken file is no settings
    function readSettings(): var {
        let setup = "config"
        if (FileStore.exists("manifest.json")) {
            try {
                const manifest = JSON.parse(FileStore.read("manifest.json"))
                if (typeof manifest?.id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(manifest.id))
                    setup = manifest.id
            } catch (error) {
                // A broken manifest leaves the setup id as "config"
            }
        }
        const file = "%LOCALAPPDATA%\\YASB\\settings\\" + setup + ".json"
        if (!FileStore.exists(file))
            return {}
        try {
            const section = JSON.parse(FileStore.read(file))?.[settingsId]
            return section !== null && typeof section === "object" && !Array.isArray(section) ? section : {}
        } catch (error) {
            console.warn(`Weather: ${file} isn't valid JSON, so the defaults are used: ${error}`)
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

    implicitWidth: label.implicitWidth
    implicitHeight: label.implicitHeight

    Label {
        id: label

        anchors.verticalCenter: parent.verticalCenter
        text: root.units === "imperial" ? "70 °F" : "21 °C"
    }
}

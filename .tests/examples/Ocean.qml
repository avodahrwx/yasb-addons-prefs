pragma ComponentBehavior: Bound

import QtQuick
import Yasb
import Yasb.Themes

Theme {
    id: ocean

    // The name of this theme's section in the config's settings file
    readonly property string prefsId: "john.ocean"
    // Reads that section, with or without Prefs on the bar. PrefsReader.qml is copied into this theme's folder
    readonly property PrefsReader stored: PrefsReader {
        addon: ocean.prefsId
    }
    readonly property var prefsValues: stored.values

    // The file may have been edited by hand, so anything unexpected is the default
    property string accent: prefsValues.accent === "blue" ? "blue" : "teal"
    property real radius: typeof prefsValues.radius === "number" ? prefsValues.radius : 8

    // The settings as the Prefs panel shows them, under this title
    readonly property string prefsTitle: "Ocean"
    readonly property var prefsItems: [
        { label: qsTr("Accent"), key: "accent", type: "choice", default: "teal",
          choices: [{ value: "teal", label: qsTr("Teal"), color: "#2aa198" },
                    { value: "blue", label: qsTr("Blue"), color: "#4a90d9" }] },
        { label: qsTr("Corners"), key: "radius", type: "number", min: 0, max: 16, step: 2, unit: "px", default: 8 },
    ]

    // Prefs calls this after it saves the file
    function prefsReload() {
        stored.reload()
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

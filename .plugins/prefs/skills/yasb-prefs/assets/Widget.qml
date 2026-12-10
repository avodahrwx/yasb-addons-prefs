pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls
import Yasb.Bar
import Yasb.Themes

// A widget whose options the Prefs panel can change. Its options and defaults are in Settings, as YASB's own widgets
// keep them. A valid value from Prefs wins over an option, and each entry's default is the option, so a wrapper that
// changes an option also changes the default the panel shows. PrefsReader.qml sits beside this file
Item {
    id: root

    component Settings: QtObject {
        required property Theme theme

        property string units: "metric"
        property bool showUnit: true
        // Minutes
        property int updateInterval: 15
        property color textColor: theme.colors.text
    }

    required property BarBase bar
    readonly property Settings settings: Settings {
        theme: root.bar.theme
    }

    // This widget's section of the config's Prefs settings file, read with or without Prefs on the bar
    readonly property string prefsId: "john.weather"
    readonly property PrefsReader stored: PrefsReader {
        addon: root.prefsId
    }
    readonly property var prefsValues: stored.values

    // Prefs calls this after it saves the file
    function prefsReload() {
        stored.reload()
    }

    // What applies: a valid value from Prefs, otherwise the option in Settings. The file can be edited by hand
    readonly property string units: ["metric", "imperial"].includes(prefsValues.units)
        ? prefsValues.units : settings.units
    readonly property bool showUnit: typeof prefsValues.showUnit === "boolean"
        ? prefsValues.showUnit : settings.showUnit
    readonly property int updateInterval: Number.isInteger(prefsValues.updateInterval)
        && prefsValues.updateInterval >= 5 && prefsValues.updateInterval <= 60
        ? prefsValues.updateInterval : settings.updateInterval

    // The settings as the Prefs panel shows them, under this title
    readonly property string prefsTitle: qsTr("Weather")
    readonly property var prefsItems: [
        { label: qsTr("Units"), key: "units", type: "choice", default: settings.units,
          choices: [{ value: "metric", label: qsTr("Celsius") }, { value: "imperial", label: qsTr("Fahrenheit") }] },
        { label: qsTr("Unit"), hint: qsTr("Shown after the temperature"), key: "showUnit", type: "toggle",
          default: settings.showUnit },
        { label: qsTr("Update every"), key: "updateInterval", type: "number", min: 5, max: 60, step: 5, unit: "min",
          default: settings.updateInterval },
    ]

    implicitWidth: label.implicitWidth
    implicitHeight: label.implicitHeight

    Label {
        id: label

        anchors.verticalCenter: parent.verticalCenter
        color: root.settings.textColor
        text: (root.units === "imperial" ? "70" : "21")
            + (root.showUnit ? (root.units === "imperial" ? " °F" : " °C") : "°")
    }
}

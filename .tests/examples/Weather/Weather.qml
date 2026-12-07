pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls
import Yasb.Bar

// A widget ready for Prefs, with one setting: the units it shows the temperature in. Prefs hands it its section,
// "john.weather", of the config's settings file, and shows the entry it offers
Item {
    id: root

    required property BarBase bar

    // The name of this widget's section in the config's settings file
    readonly property string settingsId: "john.weather"
    // The section's values. Prefs fills this in when the bar starts and after each Apply
    property var userSettings: ({})
    // Straight from the file, which may have been edited by hand, so anything unexpected is the default
    readonly property string units: userSettings.units === "imperial" ? "imperial" : "metric"

    // The settings as the Prefs panel shows them, under this title
    readonly property string prefsTitle: "Weather"
    readonly property var prefsItems: [
        { label: qsTr("Units"), key: "units", type: "choice", default: "metric",
          choices: [{ value: "metric", label: qsTr("Celsius") }, { value: "imperial", label: qsTr("Fahrenheit") }] },
    ]

    implicitWidth: label.implicitWidth
    implicitHeight: label.implicitHeight

    Label {
        id: label

        anchors.verticalCenter: parent.verticalCenter
        text: root.units === "imperial" ? "70 °F" : "21 °C"
    }
}

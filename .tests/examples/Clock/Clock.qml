pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls
import Yasb
import Yasb.Bar
import Yasb.Common

Item {
    id: root

    required property BarBase bar

    // This widget keeps its own settings, in its data folder: %LOCALAPPDATA%\YASB\data\john.clock\settings.json
    readonly property DataFolder dataFolder: DataFolder {}
    readonly property string settingsFile: dataFolder.file("settings.json")
    // The file's values, read when the widget loads and kept up to date by prefsSave(). null when the file is broken,
    // so nothing writes over it
    property var stored: read()

    // Anything unexpected in the file is the default
    readonly property bool seconds: stored?.seconds === true
    readonly property string format: stored?.format === "12h" ? "12h" : "24h"

    // The settings as the Prefs panel shows them, under this title
    readonly property string prefsId: "john.clock"
    readonly property string prefsTitle: "Clock"
    readonly property var prefsItems: [
        { label: qsTr("Seconds"), key: "seconds", type: "toggle", default: false },
        { label: qsTr("Format"), key: "format", type: "choice", default: "24h",
          choices: [{ value: "24h", label: qsTr("24-hour") }, { value: "12h", label: qsTr("12-hour") }] },
    ]
    // The values the panel shows: this widget's own
    readonly property var prefsValues: stored

    // Prefs calls this on Apply with the keys the user changed. True once they're saved
    function prefsSave(changes: var): bool {
        if (stored === null)
            return false
        const next = Object.assign({}, stored, changes)
        if (!FileStore.write(settingsFile, JSON.stringify(next, null, 2) + "\n"))
            return false
        stored = next
        return true
    }

    function read(): var {
        if (!FileStore.exists(settingsFile))
            return {}
        try {
            const values = JSON.parse(FileStore.read(settingsFile))
            return values !== null && typeof values === "object" && !Array.isArray(values) ? values : null
        } catch (error) {
            console.warn(`Clock: ${settingsFile} isn't valid JSON: ${error}`)
            return null
        }
    }

    implicitWidth: label.implicitWidth
    implicitHeight: label.implicitHeight

    Label {
        id: label

        anchors.verticalCenter: parent.verticalCenter
        text: root.format === "12h" ? (root.seconds ? "9:41:07 PM" : "9:41 PM") : (root.seconds ? "21:41:07" : "21:41")
    }
}

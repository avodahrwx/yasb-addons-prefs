import QtQuick
// In a config folder this is "../avodahrwx.prefs"; here the widget is the repository's root
import "../../.." as Addon

// The Prefs panel for the Ocean theme in ../Ocean.qml: one entry of each kind
Addon.Prefs {
    settings {
        title: qsTr("Ocean")
        tooltip: qsTr("Ocean settings")
        items: [
            { section: qsTr("Colors"), label: qsTr("Accent"), file: "john.ocean", key: "accent", type: "choice",
              default: "teal", choices: [{ value: "teal", label: qsTr("Teal"), color: "#2aa198" },
                                         { value: "blue", label: qsTr("Blue"), color: "#4a90d9" }] },
            { section: qsTr("Shape"), label: qsTr("Corners"), file: "john.ocean", key: "radius", type: "number",
              min: 0, max: 16, step: 2, unit: "px", default: 8 },
            { label: qsTr("Density"), file: "john.ocean", key: "density", type: "choice", default: "relaxed",
              choices: [{ value: "relaxed", label: qsTr("Relaxed") }, { value: "compact", label: qsTr("Compact") }] },
            { label: qsTr("Weekday"), hint: qsTr("Shown before the date"), file: "john.clock", key: "weekday",
              type: "toggle", default: true },
            { label: qsTr("Language"), file: "john.clock", key: "language", type: "choice", default: "en",
              choices: [{ value: "en", label: "English" }, { value: "de", label: "Deutsch" },
                        { value: "fr", label: "Français" }, { value: "es", label: "Español" },
                        { value: "nl", label: "Nederlands" }] },
        ]
    }
}

import QtQuick
// In a config folder this is "../avodahrwx.prefs"; here the widget is the repository's root
import "../../.." as Addon

// A settings copy of Prefs for a setup with the Ocean theme and the Weather widget. Their entries come on their own;
// the author lists one entry first, the corners, with a narrower range than Ocean offers. It replaces Ocean's own
Addon.Prefs {
    settings {
        title: qsTr("My setup")
        tooltip: qsTr("My setup's settings")
        items: [
            { section: qsTr("Look"), label: qsTr("Corners"), addon: "john.ocean", key: "radius", type: "number",
              min: 4, max: 12, step: 4, unit: "px", default: 8 },
        ]
    }
}

"""Runs the Prefs widget on a stand-in bar with the examples, applies changes, and prints what happened.

python probe_prefs.py <YASB source checkout> <config folder> '<changes JSON>'

The config folder is laid out by prefs-widget.test.js: Prefs in widgets/avodahrwx.prefs, with its bar typed loosely
so a stand-in bar can be given; Weather in widgets/Weather, Clock in widgets/john.clock and Ocean with PrefsReader in
themes/john.ocean. Set LOCALAPPDATA and YASB_CONFIG_HOME to test folders first. The panel's state is printed as
JSON before and after the changes, { entry id: value }, are applied. Run it with the checkout's own Python.
"""

import json
import os
import sys

yasb_source, config, changes = sys.argv[1], sys.argv[2], sys.argv[3]
sys.path.insert(0, os.path.join(yasb_source, "src"))
os.environ["QT_QPA_PLATFORM"] = "offscreen"

from PyQt6.QtCore import QMetaObject, QUrl  # noqa: E402
from PyQt6.QtGui import QGuiApplication  # noqa: E402
from PyQt6.QtQml import QQmlComponent, QQmlEngine  # noqa: E402
from PyQt6.QtQuick import QQuickItem  # noqa: E402, F401  # so the items come back as QQuickItem

from core.qml_types import register_qml_types  # noqa: E402  # type: ignore
from settings import QML_IMPORT_PATH  # noqa: E402  # type: ignore

app = QGuiApplication([])
register_qml_types()
engine = QQmlEngine()
engine.addImportPath(QML_IMPORT_PATH)


def create(path, properties):
    component = QQmlComponent(engine, QUrl.fromLocalFile(os.path.join(config, path)))
    made = component.createWithInitialProperties(properties)
    if made is None:
        sys.exit("\n".join(error.toString() for error in component.errors()))
    return made


ocean = create(os.path.join("themes", "john.ocean", "Ocean.qml"), {})
bar = create("Bar.qml", {"theme": ocean})
weather = create(os.path.join("widgets", "Weather", "Weather.qml"), {"bar": bar})
clock = create(os.path.join("widgets", "john.clock", "Clock.qml"), {"bar": bar})
prefs = create(os.path.join("widgets", "avodahrwx.prefs", "Prefs.qml"), {"bar": bar})
for item in (weather, clock, prefs):
    item.setParentItem(bar)
# Prefs hands out the values once the bar is built
app.processEvents()

driver = create("Driver.qml", {"prefs": prefs, "weather": weather, "clock": clock, "ocean": ocean,
                               "changes": changes})
QMetaObject.invokeMethod(driver, "run")
app.processEvents()
print(driver.property("result"))

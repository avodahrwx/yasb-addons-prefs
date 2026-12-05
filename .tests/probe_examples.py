"""Runs the Ocean theme and the Weather widget from .tests/examples with YASB's types, and prints what they read.

python probe_examples.py <YASB source checkout> <examples folder> <settings file> '<JSON text or null>'

Set LOCALAPPDATA and YASB_CONFIG_HOME to test folders first: the examples find the setup's settings file through
them. The output, as JSON, holds Ocean's accent and corners and Weather's units, as loaded ("before"), and again
after the settings file is replaced with the given text and each one's reloadSettings() runs ("after"); with null,
the file is left as it is. Run it with the checkout's own Python, which has PyQt6.
"""

import json
import os
import sys

yasb_source, examples, settings_file, rewrite = sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
sys.path.insert(0, os.path.join(yasb_source, "src"))
os.environ["QT_QPA_PLATFORM"] = "offscreen"

from PyQt6.QtCore import QMetaObject, QUrl  # noqa: E402
from PyQt6.QtGui import QColor, QGuiApplication  # noqa: E402
from PyQt6.QtQml import QQmlComponent, QQmlEngine  # noqa: E402

from core.qml_types import register_qml_types  # noqa: E402  # type: ignore
from settings import QML_IMPORT_PATH  # noqa: E402  # type: ignore

app = QGuiApplication([])
register_qml_types()
engine = QQmlEngine()
engine.addImportPath(QML_IMPORT_PATH)


def create(file, properties):
    component = QQmlComponent(engine, QUrl.fromLocalFile(os.path.join(examples, file)))
    made = component.createWithInitialProperties(properties)
    if made is None:
        sys.exit("\n".join(error.toString() for error in component.errors()))
    return made


ocean = create("Ocean.qml", {})
# The widget's bar is required; nothing here uses it
weather = create(os.path.join("Weather", "Weather.qml"), {"bar": None})


def values():
    accent = ocean.property("colors").property("accent")
    return {
        "accent": accent.name() if isinstance(accent, QColor) else accent,
        "radius": ocean.property("popup").property("radius"),
        "units": weather.property("units"),
    }


result = {"before": values()}
if rewrite is not None:
    with open(settings_file, "w", encoding="utf-8") as file:
        file.write(rewrite)
    QMetaObject.invokeMethod(ocean, "reloadSettings")
    QMetaObject.invokeMethod(weather, "reloadSettings")
    app.processEvents()
result["after"] = values()
print(json.dumps(result))

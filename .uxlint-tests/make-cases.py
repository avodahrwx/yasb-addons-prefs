"""Writes the yasb-uxlint cases for Prefs: its situations under YASB's default theme and Purrlescence, in dark and
light mode, on a top bar at 100%; then its first situation on the other edges, at 150% and 200%, on a fresh start, on
a small screen and on two bars.

    python .uxlint-tests/make-cases.py

Run it again before each run, as some fixtures hold times relative to now. Then render the cases on the screen with
the yasb-uxlint skill's runner, from a clone of yasb-uxlint beside this repository or the installed skill:

    python <yasb-uxlint skill>/scripts/run_cases.py --yasb <YASB> --cases .uxlint-tests/cases \
        --runs .uxlint-tests/out --full --title "Prefs"

Each run goes in .uxlint-tests/out/runs/<date and time>, compared with the newest baseline, and
.uxlint-tests/out/latest.html opens its report. At a release, add --save-baseline <version>.

It shows the settings of Displays, Drives, Tasks and Purrlescence, so it needs clones of yasb-addons-displays,
yasb-addons-drives, yasb-addons-tasks and catelier beside this repository.

The cases and fixtures are written again on every run, and out/ holds the pictures: none of them are committed.
"""

import copy
import json
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
PROJECTS = REPO.parent
CASES = HERE / "cases"
FIXTURES = HERE / "fixtures"
ADDON = "avodahrwx.prefs"
# The yasb-uxlint skill's stand-in for an addon's script: prints fake-output.json from its folder
FAKE_SCRIPT = "../print-json.ps1"
# The other addons and the theme these cases use, from clones beside this repository
SIBLINGS = {"avodahrwx.prefs": "yasb-addons-prefs", "avodahrwx.displays": "yasb-addons-displays",
            "avodahrwx.drives": "yasb-addons-drives", "avodahrwx.tasks": "yasb-addons-tasks",
            "avodahrwx.purrlescence": "catelier/catelier/themes/avodahrwx.purrlescence"}
THEMES = ["default", "avodahrwx.purrlescence"]
SCHEMES = ["dark", "light"]
EDGES = ["top", "bottom", "left", "right"]
SCALES = [1.0, 1.5, 2.0]


def addon_path(addon_id: str) -> str:
    """An addon's folder as a case gives it, relative to the cases folder."""
    return "../.." if addon_id == ADDON else "../../../" + SIBLINGS[addon_id]


def write(name: str, data: object) -> str:
    """A fixture, as JSON unless it's text already, with its path as a case gives it."""
    path = FIXTURES / name
    path.write_text(data if isinstance(data, str) else json.dumps(data, indent=2, ensure_ascii=False) + "\n",
                    encoding="utf-8")
    return f"../fixtures/{name}"


def fake(addon: str, output: str) -> dict:
    """Swaps the addon's script, such as drives.ps1, for one that prints output."""
    script = addon.split(".", 1)[1] + ".ps1"
    return {f"{addon}/{script}": FAKE_SCRIPT, f"{addon}/fake-output.json": output}



def monitor(number: int, name: str, active: bool, main: bool, width: int = 2560, height: int = 1440,
            x: int = 0) -> dict:
    """A made-up monitor in displays.ps1's list format, its left edge at x on the desktop while it's on."""
    entry = {
        "id": f"CTS{number:04d}-FAKE{number:04d}", "name": name, "connection": "DisplayPort", "active": active,
        "main": main, "hmonitor": 1000 + number if active else 0,
        "mode": {"width": width, "height": height, "hz": 60, "rate": 60} if active else None,
        "rotation": 0, "hdr": {"supported": number == 1, "on": False},
        "modes": [{"width": width, "height": height, "rates": [144, 120, 60]},
                  {"width": 1920, "height": 1080, "rates": [120, 60]}],
        "native": {"width": width, "height": height},
    }
    if active:
        entry["position"] = {"x": x, "y": 0}
    return entry


def displays_state(kind: str) -> dict:
    a, b, c = "Contoso 27Q", "Fabrikam UltraWide", "Northwind 24"
    states = {
        "one": ("single", [monitor(1, a, True, True)]),
        "two": ("extend", [monitor(1, a, True, True), monitor(2, b, True, False, 3440, 1440, x=2560)]),
        "two-one-off": ("single", [monitor(1, a, True, True), monitor(2, b, False, False, 3440, 1440)]),
        "three": ("extend", [monitor(1, a, True, True), monitor(2, b, True, False, 3440, 1440, x=2560),
                             monitor(3, c, True, False, 1920, 1080, x=6000)]),
        "three-long-names": ("extend", [
            monitor(1, "Contoso UltraWide Professional 34 Curved", True, True, 3440, 1440),
            monitor(2, "Fabrikam Studio Display Reference 27", True, False, x=3440),
            monitor(3, "Wide World Importers Portable 15", True, False, 1920, 1080, x=6000)]),
        "twins-reversed": ("extend", [monitor(2, a, True, False, x=2560), monitor(1, a, True, True)]),
    }
    layout, monitors = states[kind]
    return {"layout": layout, "monitors": monitors, "pending": None}


def drives_state(kind: str) -> dict:
    """drives.ps1's output, from the real one in Drives' own test fixtures, changed for the situation."""
    source = PROJECTS / SIBLINGS["avodahrwx.drives"] if ADDON != "avodahrwx.drives" else REPO
    state = json.loads((source / ".tests" / "fixtures" / "windows-drives.json").read_text(encoding="utf-8"))
    if kind == "warning":
        state["disks"][0]["health"] = "Warning"
        state["volumes"][0]["free"] = state["volumes"][0]["size"] // 50
    elif kind == "critical":
        state["disks"][1]["health"] = "Unhealthy"
    elif kind == "one":
        state["disks"] = state["disks"][:1]
        state["volumes"] = [v for v in state["volumes"] if v["disk"] == state["disks"][0]["number"]]
    elif kind == "five":
        for number in range(3, 5):
            disk = dict(state["disks"][0], number=number + 10, model=f"Fake Disk {number}")
            state["disks"].append(disk)
            state["volumes"].append({"letter": chr(ord("H") + number), "label": f"Data {number}",
                                     "size": disk["size"], "free": disk["size"] // 3, "disk": disk["number"]})
    return state


LHM_OFF = {"settings": {"avodahrwx.drives": {"lhmUrl": "http://127.0.0.1:9/data.json"}}}

SITUATIONS = {"no-supporting-addon": "No addon that offers settings", "displays": "Displays' settings",
              "tasks": "Tasks' settings", "theme-only": "The theme's settings only",
              "all": "Displays, Drives, Tasks and the theme", "changes-waiting": "A change waiting for Apply",
              "broken-file": "A settings file that can't be read",
              "broken-section": "A settings file with a broken section"}


def matrix() -> dict:
    two = fake("avodahrwx.displays", write("displays-two.json", displays_state("two")))
    drives_ok = fake("avodahrwx.drives", write("drives-healthy.json", drives_state("healthy")))
    prefs_file = "local/YASB/data/avodahrwx.prefs/config.json"
    with_displays = ["avodahrwx.displays", ADDON]
    return {
        "open": ADDON, "wait": 3000,
        "variants": {
            # Prefs alone on YASB's default theme, which offers no settings
            "no-supporting-addon": {"widgets": [ADDON], "theme": "default",
                                    "expect": [{"widget": ADDON, "eval": "entries.length", "equals": 0}]},
            "displays": {"widgets": with_displays, "replace": two, "theme": "default"},
            "tasks": {"widgets": ["avodahrwx.tasks", ADDON], "theme": "default"},
            "theme-only": {"widgets": [ADDON], "theme": "avodahrwx.purrlescence"},
            "all": {"widgets": ["avodahrwx.displays", "avodahrwx.drives", "avodahrwx.tasks", ADDON],
                    "replace": two | drives_ok} | LHM_OFF,
            "changes-waiting": {"widgets": with_displays, "replace": two,
                                "actions": [{"widget": ADDON,
                                             "eval": "setValue(entries[0], entries[0].choices[1].value)"}],
                                "expect": [{"widget": ADDON, "eval": "pendingCount", "equals": 1}]},
            "broken-file": {"widgets": with_displays, "replace": two,
                            "files": {prefs_file: write("prefs-broken.json", "{ broken")},
                            "allow": ["PrefsReader: .* can't be read"]},
            "broken-section": {"widgets": with_displays, "replace": two,
                               "files": {prefs_file: write("prefs-section.json",
                                                           {"avodahrwx.displays": "not an object"})},
                               "allow": ["PrefsReader: .* can't be read"]},
        },
    }


def case_for(matrix: dict, variant: str, theme: str, scheme: str, edge: str, scale: float, revision: int) -> dict:
    part = copy.deepcopy(matrix["variants"][variant])
    theme = part.pop("theme", theme)
    case = {key: copy.deepcopy(value) for key, value in matrix.items() if key != "variants"}
    for key, value in part.items():
        case[key] = case.get(key, []) + value if key == "expect" else value
    case["addons"] = {addon_id: addon_path(addon_id) for addon_id in case["widgets"]}
    if theme != "default":
        case["addons"][theme] = addon_path(theme)
    tag = "default" if theme == "default" else "purr"
    short = ADDON.split(".", 1)[1]
    case["situation"] = SITUATIONS.get(variant, variant.replace("-", " "))
    case.update(name=f"{short}-{variant}-{tag}-{scheme}-{edge}-{int(scale * 100)}-r{revision}", theme=theme,
                scheme=scheme, edge=edge, scale=scale, revision=revision)
    return case


def expand(matrix: dict) -> list[dict]:
    variants = list(matrix["variants"])
    cases = [case_for(matrix, variant, theme, scheme, "top", 1.0, 1)
             for variant in variants for theme in THEMES for scheme in SCHEMES]
    first = variants[0]
    cases += [case_for(matrix, first, "default", "dark", edge, 1.0, 1) for edge in EDGES[1:]]
    cases += [case_for(matrix, first, "default", "dark", "top", scale, 1) for scale in SCALES[1:]]
    cases.append(case_for(matrix, first, "default", "dark", "top", 1.0, 0))
    # A laptop at 150%, and two bars, each once
    small = case_for(matrix, first, "default", "dark", "top", 1.5, 1)
    small.update(name=small["name"].replace(f"-{first}-", f"-{first}-small-screen-", 1),
                 situation=small["situation"] + ", on a 1366 x 768 screen", screen={"width": 1366, "height": 768})
    two = case_for(matrix, first, "default", "dark", "top", 1.0, 1)
    two.update(name=two["name"].replace(f"-{first}-", f"-{first}-two-bars-", 1),
               situation=two["situation"] + ", on two bars", bars=2)
    cases += [small, two]
    unique = {case["name"]: case for case in cases}
    return list(unique.values())


def main() -> None:
    for folder in (CASES, FIXTURES):
        shutil.rmtree(folder, ignore_errors=True)
        folder.mkdir()
    cases = expand(matrix())
    for case in cases:
        (CASES / f"{case['name']}.json").write_text(json.dumps(case, indent=2, ensure_ascii=False) + "\n",
                                                    encoding="utf-8")
    print(f"{len(cases)} cases in {CASES}")


if __name__ == "__main__":
    main()

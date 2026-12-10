// Runs the Prefs widget itself, on a stand-in bar with the examples: Ocean reads the file through PrefsReader, Weather
// takes its values from Prefs, and Clock keeps its own settings and saves them through prefsSave(). Needs a YASB
// source checkout with its packages in .venv, as examples.test.js does; without one, these tests are skipped.
const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const os = require("node:os")
const path = require("node:path")
const { spawnSync } = require("node:child_process")

const repo = path.join(__dirname, "..")
const examples = path.join(__dirname, "examples")
const yasbSource = process.env.YASB_SOURCE
    ?? [path.join(repo, "..", "yasb"), path.join(os.homedir(), "src", "yasb")].find(folder => fs.existsSync(folder))
    ?? path.join(repo, "..", "yasb")
const python = path.join(yasbSource, ".venv", "Scripts", "python.exe")
const skip = fs.existsSync(python) ? false : `no YASB checkout at ${yasbSource}`

const PREFS_FILES = ["Prefs.qml", "PrefsBus.qml", "PrefsSection.qml", "PrefsTooltip.qml", "prefs-logic.js", "qmldir"]

// A bar the widgets can be given: Prefs reads only its theme and edge, and finds the addons among its children
const BAR = `import QtQuick
import Yasb.Themes

Item {
    property Theme theme
    property string edge: "top"
}
`

// Opens the panel's state, applies the changes and reports the state again
const DRIVER = `import QtQuick

QtObject {
    property var prefs
    property var weather
    property var clock
    property var ocean
    property string changes: "{}"
    property string result: ""

    function snapshot(): var {
        const shown = {}
        const editable = {}
        for (const entry of prefs.entries) {
            shown[entry.id] = prefs.shownValue(entry)
            editable[entry.id] = prefs.editable(entry)
        }
        return {
            shown: shown, editable: editable, message: prefs.message, pending: Object.keys(prefs.pending).sort(),
            weather: weather.units, clock: { seconds: clock.seconds, format: clock.format }, accent: ocean.accent,
        }
    }

    function run() {
        prefs.gatherOffers()
        prefs.readFile()
        const before = snapshot()
        const map = JSON.parse(changes)
        for (const id in map)
            prefs.setValue(prefs.entries.find(entry => entry.id === id), map[id])
        const applied = Object.keys(map).length > 0 ? prefs.apply() : null
        result = JSON.stringify({ before: before, applied: applied, after: snapshot() })
    }
}
`

function write(file, text) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, text)
}

// Lays out a config with Prefs and the examples, runs the probe, and returns its report with the files afterwards.
// prefsFile and clockFile are the starting text of Prefs' settings file and Clock's own, or null for none; a clockFile
// of "folder" puts a folder in its place, so Clock can't save
function run({ prefsFile = null, clockFile = null, changes = {} }) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "prefs-widget-"))
    const config = path.join(root, "config")
    const local = path.join(root, "local")
    const data = path.join(local, "YASB", "data")
    const prefsFolder = path.join(config, "widgets", "avodahrwx.prefs")
    for (const name of PREFS_FILES) {
        let text = fs.readFileSync(path.join(repo, name), "utf8")
        if (name === "Prefs.qml")
            text = text.replace("required property BarBase bar", "required property Item bar")
        write(path.join(prefsFolder, name), text)
    }
    write(path.join(config, "themes", "john.ocean", "Ocean.qml"), fs.readFileSync(path.join(examples, "Ocean.qml")))
    write(path.join(config, "themes", "john.ocean", "PrefsReader.qml"),
        fs.readFileSync(path.join(repo, "PrefsReader.qml")))
    write(path.join(config, "widgets", "Weather", "Weather.qml"),
        fs.readFileSync(path.join(examples, "Weather", "Weather.qml")))
    write(path.join(config, "widgets", "john.clock", "Clock.qml"),
        fs.readFileSync(path.join(examples, "Clock", "Clock.qml")))
    write(path.join(config, "Bar.qml"), BAR)
    write(path.join(config, "Driver.qml"), DRIVER)
    const settingsFile = path.join(data, "avodahrwx.prefs", "config.json")
    const clockSettings = path.join(data, "john.clock", "settings.json")
    if (prefsFile !== null)
        write(settingsFile, prefsFile)
    if (clockFile === "folder")
        fs.mkdirSync(clockSettings, { recursive: true })
    else if (clockFile !== null)
        write(clockSettings, clockFile)
    try {
        const result = spawnSync(python, [path.join(__dirname, "probe_prefs.py"), yasbSource, config,
            JSON.stringify(changes)], {
            encoding: "utf8", timeout: 120000,
            env: { ...process.env, LOCALAPPDATA: local, YASB_CONFIG_HOME: config },
        })
        assert.equal(result.status, 0, result.stderr)
        const report = JSON.parse(result.stdout.trim().split("\n").pop())
        // A file's JSON, its text when it isn't JSON, or null when there's no file
        const read = file => {
            if (!fs.existsSync(file) || !fs.statSync(file).isFile())
                return null
            const text = fs.readFileSync(file, "utf8")
            try {
                return JSON.parse(text)
            } catch (error) {
                return text
            }
        }
        report.prefsFile = read(settingsFile)
        report.clockFile = read(clockSettings)
        report.log = result.stderr
        return report
    } finally {
        fs.rmSync(root, { recursive: true, force: true })
    }
}

test("the panel shows an addon's own settings, and Apply saves each addon's changes where it keeps them",
    { skip }, () => {
        const report = run({
            clockFile: JSON.stringify({ format: "12h", other: "kept" }),
            changes: { "john.clock/seconds": true, "john.weather/units": "imperial", "john.ocean/accent": "blue" },
        })
        assert.equal(report.before.shown["john.clock/format"], "12h")
        assert.equal(report.before.clock.format, "12h")
        assert.equal(report.applied, true, report.after.message)
        assert.deepEqual(report.after.pending, [])
        // Clock got only the changed key, and its file keeps everything else
        assert.deepEqual(report.clockFile, { format: "12h", other: "kept", seconds: true })
        assert.deepEqual(report.after.clock, { seconds: true, format: "12h" })
        // Prefs' file holds the others, and nothing of Clock's
        assert.deepEqual(report.prefsFile, { "john.weather": { units: "imperial" }, "john.ocean": { accent: "blue" } })
        // Weather was handed its values, and Ocean read the file again
        assert.equal(report.after.weather, "imperial")
        assert.equal(report.after.accent, "blue")
        assert.equal(report.after.shown["john.clock/seconds"], true)
    })

test("a failed prefsSave() keeps that addon's changes pending and names it; the others are saved", { skip }, () => {
    const report = run({
        clockFile: "folder",
        changes: { "john.clock/seconds": true, "john.weather/units": "imperial" },
    })
    assert.equal(report.applied, false)
    assert.deepEqual(report.after.pending, ["john.clock/seconds"])
    assert.match(report.after.message, /Couldn't save Clock's settings/)
    assert.deepEqual(report.prefsFile, { "john.weather": { units: "imperial" } })
    assert.equal(report.after.weather, "imperial")
})

test("an addon whose own settings can't be read is greyed out, and the rest still work", { skip }, () => {
    const report = run({ clockFile: "{ broken", changes: { "john.weather/units": "imperial" } })
    assert.equal(report.before.editable["john.clock/seconds"], false)
    assert.equal(report.before.editable["john.weather/units"], true)
    assert.match(report.before.message, /Clock's settings can't be read/)
    assert.equal(report.applied, true)
    // Nothing wrote over the broken file
    assert.equal(report.clockFile, "{ broken")
})

test("a broken settings file greys out the others, but not an addon that keeps its own settings", { skip }, () => {
    const report = run({ prefsFile: "{ broken", changes: { "john.clock/format": "12h" } })
    assert.equal(report.before.editable["john.weather/units"], false)
    assert.equal(report.before.editable["john.clock/format"], true)
    assert.equal(report.applied, true, report.after.message)
    assert.deepEqual(report.clockFile, { format: "12h" })
})

test("a section left in Prefs' file for an addon that keeps its own settings is left alone", { skip }, () => {
    const report = run({
        prefsFile: JSON.stringify({ "john.clock": { format: "12h" } }),
        changes: { "john.clock/seconds": true },
    })
    // The panel shows Clock's own values, not the old section
    assert.equal(report.before.shown["john.clock/format"], "24h")
    assert.deepEqual(report.clockFile, { seconds: true })
    assert.deepEqual(report.prefsFile, { "john.clock": { format: "12h" } })
})

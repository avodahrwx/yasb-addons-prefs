// Compiles the examples in DEVELOPERS.md against YASB, and runs them: the Ocean theme, which reads the config's
// settings file through PrefsReader, against test folders, and the Weather widget with the values Prefs would give it.
// Needs a YASB source checkout with its packages in .venv: YASB_SOURCE, or yasb next to this repository, or ~/src/yasb.
// Without one, these tests are skipped.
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

// Ocean's accents and corners, Weather's units
const TEAL = "#2aa198"
const BLUE = "#4a90d9"

// Runs the examples with a config folder holding this manifest (none when null) and Prefs' data folder holding the
// config's file with this text (none when null), named after configId. Then replaces the file with rewrite, when given.
// Weather gets weather as its prefsValues
function probe({ manifest = null, configId = "config", settings = null, rewrite = null, weather = {} }) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "prefs-examples-"))
    const config = path.join(root, "config")
    const local = path.join(root, "local")
    const folder = path.join(local, "YASB", "data", "avodahrwx.prefs")
    fs.mkdirSync(config, { recursive: true })
    fs.mkdirSync(folder, { recursive: true })
    if (manifest !== null)
        fs.writeFileSync(path.join(config, "manifest.json"), manifest)
    const file = path.join(folder, `${configId}.json`)
    if (settings !== null)
        fs.writeFileSync(file, settings)
    try {
        const result = spawnSync(python, [path.join(__dirname, "probe_examples.py"), yasbSource, examples, file,
            JSON.stringify(rewrite), JSON.stringify(weather)], {
            encoding: "utf8", timeout: 120000,
            env: { ...process.env, LOCALAPPDATA: local, YASB_CONFIG_HOME: config },
        })
        assert.equal(result.status, 0, result.stderr)
        return JSON.parse(result.stdout.trim().split("\n").pop())
    } finally {
        fs.rmSync(root, { recursive: true, force: true })
    }
}

test("the examples compile against YASB", { skip }, () => {
    const checkPy = findCheckPy()
    const result = spawnSync(python, [checkPy, repo, "--yasb", yasbSource], { encoding: "utf8", timeout: 120000 })
    assert.equal(result.status, 0, `${result.stdout}${result.stderr}`)
})

test("a theme that reads the file reads its section of the file named after the config, and again on prefsReload()",
    { skip }, () => {
        const result = probe({
            manifest: JSON.stringify({ id: "john.config", type: "config" }),
            configId: "john.config",
            settings: JSON.stringify({ "john.ocean": { accent: "blue", radius: 4 } }),
            rewrite: JSON.stringify({ "john.ocean": { radius: 12 } }),
        })
        assert.deepEqual(result.before, { accent: BLUE, radius: 4, units: "metric" })
        assert.deepEqual(result.after, { accent: TEAL, radius: 12, units: "metric" })
    })

test("a widget that leaves the reading to Prefs uses the values it's given, and its default for anything else",
    { skip }, () => {
        assert.equal(probe({ weather: { units: "imperial" } }).before.units, "imperial")
        assert.equal(probe({ weather: { units: "kelvin" } }).before.units, "metric")
        assert.equal(probe({ weather: { units: 5 } }).before.units, "metric")
        assert.equal(probe({}).before.units, "metric")
        // It never reads the file itself
        const file = JSON.stringify({ "john.weather": { units: "imperial" } })
        assert.equal(probe({ settings: file }).before.units, "metric")
    })

test("without a manifest the file is config.json", { skip }, () => {
    const result = probe({ settings: JSON.stringify({ "john.ocean": { accent: "blue" } }) })
    assert.equal(result.before.accent, BLUE)
    const broken = probe({ manifest: "{ broken", settings: JSON.stringify({ "john.ocean": { accent: "blue" } }) })
    assert.equal(broken.before.accent, BLUE)
})

test("no file, a broken file, a section that isn't an object or a wrong type leaves the defaults", { skip }, () => {
    const defaults = { accent: TEAL, radius: 8, units: "metric" }
    assert.deepEqual(probe({}).before, defaults)
    assert.deepEqual(probe({ settings: "{ broken" }).before, defaults)
    assert.deepEqual(probe({ settings: JSON.stringify({ "john.ocean": "blue" }) }).before, defaults)
    assert.deepEqual(probe({ settings: JSON.stringify({ "john.ocean": { radius: "4" } }) }).before, defaults)
    // Settings at the top of the file, outside any section, belong to no addon
    assert.deepEqual(probe({ settings: JSON.stringify({ accent: "blue" }) }).before, defaults)
})

// The yasb skill's check.py: CHECK_PY, or the newest one in Claude Code's plugin cache
function findCheckPy() {
    if (process.env.CHECK_PY)
        return process.env.CHECK_PY
    const cache = path.join(os.homedir(), ".config", "claude", "plugins", "cache", "yasb-skills", "yasb")
    const versions = fs.existsSync(cache) ? fs.readdirSync(cache).sort().reverse() : []
    for (const version of versions) {
        const file = path.join(cache, version, "skills", "yasb", "scripts", "check.py")
        if (fs.existsSync(file))
            return file
    }
    throw new Error(`check.py not found under ${cache}; set CHECK_PY`)
}

test("the examples' copy of PrefsReader.qml is the repository's", () => {
    const copy = fs.readFileSync(path.join(examples, "PrefsReader.qml"))
    assert.ok(copy.equals(fs.readFileSync(path.join(repo, "PrefsReader.qml"))),
        "copy PrefsReader.qml into .tests/examples")
})

test("DEVELOPERS.md shows the examples as they are in .tests/examples", () => {
    const guide = fs.readFileSync(path.join(repo, "DEVELOPERS.md"), "utf8").replace(/\r\n/g, "\n")
    for (const file of ["Ocean.qml", path.join("Clock", "Clock.qml"), path.join("Weather", "Weather.qml")]) {
        const text = fs.readFileSync(path.join(examples, file), "utf8").replace(/\r\n/g, "\n").trimEnd()
        assert.ok(guide.includes("```qml\n" + text + "\n```"), `DEVELOPERS.md doesn't show ${file} as it is`)
    }
})

test("the skill's assets are copies of the repository's PrefsReader.qml and the Clock example", () => {
    const assets = path.join(repo, ".plugins", "prefs", "skills", "yasb-prefs", "assets")
    const same = (copy, original) => fs.readFileSync(copy).equals(fs.readFileSync(original))
    assert.ok(same(path.join(assets, "PrefsReader.qml"), path.join(repo, "PrefsReader.qml")),
        "copy PrefsReader.qml into the skill's assets")
    assert.ok(same(path.join(assets, "OwnSettings.qml"), path.join(examples, "Clock", "Clock.qml")),
        "copy .tests/examples/Clock/Clock.qml into the skill's assets as OwnSettings.qml")
})

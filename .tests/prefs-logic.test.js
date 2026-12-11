// The Prefs logic, run with Node: node --test .tests/*.test.js
const test = require("node:test")
const assert = require("node:assert/strict")
const path = require("node:path")

const logic = require(path.join(__dirname, "..", "prefs-logic.js"))
const addon = "avodahrwx.purrlescence"
const border = { label: "Border", addon, key: "barBorder", type: "choice", default: "muted",
    choices: [{ value: "none", label: "None" }, { value: "muted", label: "Muted" },
        { value: "accent", label: "Accent" }] }
const flavor = { label: "Flavor", addon, key: "flavor", type: "choice", default: "auto",
    choices: ["auto", "latte", "frappe", "macchiato", "mocha"] }
const accent = { label: "Accent", addon, key: "accent", type: "choice", default: "mauve",
    choices: [{ value: "mauve", color: "#cba6f7" }, { value: "blue", color: "#89b4fa" }] }
const corners = { section: "Bar", label: "Corners", addon, key: "radius", type: "number", min: 0, max: 20, step: 2,
    unit: "px", default: 8 }
const seconds = { label: "Seconds", hint: "On the clock", addon: "avodahrwx.clock", key: "seconds", type: "toggle",
    default: false }

function entry(item) {
    const result = logic.checkEntries([item])
    assert.deepEqual(result.problems, [])
    return result.entries[0]
}

test("entries: ids, normalized choices and styles", () => {
    const { entries, problems } = logic.checkEntries([border, flavor, accent, corners, seconds])
    assert.deepEqual(problems, [])
    assert.deepEqual(entries.map(e => e.style), ["buttons", "dropdown", "swatches", "number", "toggle"])
    assert.equal(entries[0].id, "avodahrwx.purrlescence/barBorder")
    assert.deepEqual(entries[1].choices[1], { value: "latte", label: "latte", color: "" })
    assert.deepEqual(entries[2].choices[0], { value: "mauve", label: "mauve", color: "#cba6f7" })
    assert.equal(entries[3].section, "Bar")
    assert.equal(entries[3].unit, "px")
    assert.equal(entries[4].hint, "On the clock")
    assert.equal(entries[0].section, "")
})

test("entries: broken items are left out, each with a reason", () => {
    const broken = [
        "text",
        { addon, key: "a", type: "toggle", default: true },
        { label: "A", addon: "..\\evil", key: "a", type: "toggle", default: true },
        { label: "A", addon, type: "toggle", default: true },
        { label: "A", addon, key: "a", type: "text", default: "" },
        { label: "A", addon, key: "a", type: "choice", choices: [], default: "x" },
        { label: "A", addon, key: "a", type: "choice", choices: ["x"], default: "y" },
        { label: "A", addon, key: "a", type: "choice", choices: [{ value: {} }], default: "x" },
        { label: "A", addon, key: "a", type: "toggle", default: "yes" },
        { label: "A", addon, key: "a", type: "number", min: 0, max: 10, default: 5 },
        { label: "A", addon, key: "a", type: "number", min: 10, max: 0, step: 1, default: 5 },
        { label: "A", addon, key: "a", type: "number", min: 0, max: 10, step: 1, default: 11 },
    ]
    const { entries, problems } = logic.checkEntries(broken)
    assert.equal(entries.length, 0)
    assert.equal(problems.length, broken.length)
    assert.match(problems[1], /^Item 2 needs a label/)
    assert.match(problems[2], /^Item 3 \(A\) needs an addon/)
    assert.match(problems[4], /must be choice, toggle or number/)
})

test("entries: a second item with the same addon and key is left out", () => {
    const { entries, problems } = logic.checkEntries([border, { ...border, label: "Again" }])
    assert.equal(entries.length, 1)
    assert.match(problems[0], /^Item 2 \(Again\) has the same addon and key/)
})

test("entries: items that aren't a list make no entries", () => {
    assert.deepEqual(logic.checkEntries(undefined), { entries: [], problems: [] })
})

test("an existing file with no text is unreadable, so it is refused", () => {
    const refused = "is empty or couldn't be read"
    const change = { [addon]: { changes: { radius: 4 }, defaults: { radius: 8 } } }
    assert.deepEqual(logic.parseSettings("", true), { ok: false, values: {}, error: refused })
    assert.deepEqual(logic.parseSettings(" \n", true), { ok: false, values: {}, error: refused })
    assert.deepEqual(logic.mergeSettings("", true, change), { ok: false, text: "", error: refused })
    assert.deepEqual(logic.parseSettings("", false), { ok: true, values: {}, error: "" })
    assert.deepEqual(logic.mergeSettings("", false, change),
        { ok: true, text: '{\n  "avodahrwx.purrlescence": {\n    "radius": 4\n  }\n}\n', error: "" })
})

test("parsing a settings file", () => {
    assert.deepEqual(logic.parseSettings("", false), { ok: true, values: {}, error: "" })
    assert.deepEqual(logic.parseSettings("  \n", false), { ok: true, values: {}, error: "" })
    assert.deepEqual(logic.parseSettings('{ "accent": "blue" }', true),
        { ok: true, values: { accent: "blue" }, error: "" })
    assert.deepEqual(logic.parseSettings("{ accent", true), { ok: false, values: {}, error: "isn't valid JSON" })
    assert.deepEqual(logic.parseSettings("[1]", true), { ok: false, values: {}, error: "should hold one JSON object" })
    assert.deepEqual(logic.parseSettings("null", true), { ok: false, values: {}, error: "should hold one JSON object" })
})

test("an addon's section of the file", () => {
    const file = logic.parseSettings('{ "a.one": { "accent": "blue" }, "a.two": 5 }', true)
    assert.deepEqual(logic.sectionOf(file, "a.one"), { ok: true, values: { accent: "blue" }, error: "" })
    assert.deepEqual(logic.sectionOf(file, "a.three"), { ok: true, values: {}, error: "" })
    assert.deepEqual(logic.sectionOf(file, "a.two"),
        { ok: false, values: {}, error:'has a "a.two" that isn\'t an object' })
    const broken = logic.parseSettings("{", true)
    assert.deepEqual(logic.sectionOf(broken, "a.one"), { ok: false, values: {}, error: "isn't valid JSON" })
})

test("the config id comes from the config's manifest", () => {
    assert.equal(logic.configId('{ "id": "avodahrwx.catelier", "type": "config" }'), "avodahrwx.catelier")
    assert.equal(logic.configId(""), "config")
    assert.equal(logic.configId("{ broken"), "config")
    assert.equal(logic.configId('{ "title": "Mine" }'), "config")
    assert.equal(logic.configId('{ "id": "..\\\\evil" }'), "config")
    assert.equal(logic.configId('["avodahrwx.catelier"]'), "config")
})

test("the config id follows YASB's rule: login.name in lower case, or none", () => {
    for (const id of ["john.frame", "my-login.config2", "a1.b"])
        assert.equal(logic.configId(JSON.stringify({ id })), id, id)
    for (const id of ["MyConfig", "myconfig", "John.Frame", "john.Frame", "john.2frame", "john.frame.x", "john_x.frame",
        "config", "john.my-config", " john.frame", 5])
        assert.equal(logic.configId(JSON.stringify({ id })), "config", String(id))
})

test("a section's value, or the default when it doesn't fit", () => {
    assert.equal(logic.valueFor(entry(border), { barBorder: "accent" }), "accent")
    assert.equal(logic.valueFor(entry(border), { barBorder: "loud" }), "muted")
    assert.equal(logic.valueFor(entry(border), {}), "muted")
    assert.equal(logic.valueFor(entry(corners), { radius: 12 }), 12)
    assert.equal(logic.valueFor(entry(corners), { radius: "12" }), 8)
    assert.equal(logic.valueFor(entry(corners), { radius: 40 }), 8)
    assert.equal(logic.valueFor(entry(seconds), { seconds: true }), true)
    assert.equal(logic.valueFor(entry(seconds), { seconds: 1 }), false)
})

test("choices and numbers as the panel shows them", () => {
    assert.equal(logic.choiceIndex(entry(border), "accent"), 2)
    assert.equal(logic.choiceIndex(entry(border), "loud"), -1)
    assert.equal(logic.choiceLabel(entry(border), "accent"), "Accent")
    assert.equal(logic.choiceLabel(entry(border), "loud"), "")
    assert.equal(logic.numberText(entry(corners), 8), "8 px")
    assert.equal(logic.numberText(entry({ ...corners, unit: undefined }), 8), "8")
    assert.equal(logic.snapNumber(entry(corners), 7.2), 8)
    assert.equal(logic.snapNumber(entry(corners), -3), 0)
    assert.equal(logic.snapNumber(entry(corners), 99), 20)
    const tenths = entry({ ...corners, min: 0, max: 1, step: 0.1, default: 0.5 })
    assert.equal(logic.snapNumber(tenths, 0.30000000000000004), 0.3)
})

test("pending changes grouped by section", () => {
    const { entries } = logic.checkEntries([border, corners, seconds])
    const pending = { "avodahrwx.purrlescence/barBorder": "accent", "avodahrwx.clock/seconds": true }
    assert.deepEqual(logic.changesBySection(entries, pending), {
        "avodahrwx.purrlescence": { changes: { barBorder: "accent" }, defaults: { barBorder: "muted" } },
        "avodahrwx.clock": { changes: { seconds: true }, defaults: { seconds: false } },
    })
    assert.deepEqual(logic.changesBySection(entries, {}), {})
})

test("merging changes into the file's sections", () => {
    const purr = changes => ({ [addon]: { changes, defaults: { barBorder: "muted", radius: 8 } } })
    const json = value => JSON.stringify(value, null, 2) + "\n"
    assert.deepEqual(logic.mergeSettings("", false, purr({ barBorder: "accent" })),
        { ok: true, text: json({ [addon]: { barBorder: "accent" } }), error: "" })
    // Other sections and other keys stay as they were
    const before = JSON.stringify(
        { "john.weather": { units: "metric" }, [addon]: { accent: "blue", barBorder: "none" } })
    assert.deepEqual(logic.mergeSettings(before, true, purr({ barBorder: "muted" })),
        { ok: true, text: json({ "john.weather": { units: "metric" }, [addon]: { accent: "blue" } }), error: "" })
    // A section left empty goes, and a file left empty is {}
    assert.deepEqual(logic.mergeSettings(JSON.stringify({ [addon]: { radius: 4 } }), true, purr({ radius: 8 })),
        { ok: true, text: "{}\n", error: "" })
    // Two sections at once
    const both = { ...purr({ radius: 4 }),
        "john.weather": { changes: { units: "imperial" }, defaults: { units: "metric" } } }
    assert.deepEqual(logic.mergeSettings("", false, both),
        { ok: true, text: json({ [addon]: { radius: 4 }, "john.weather": { units: "imperial" } }), error: "" })
    // Refused: a broken file, or a section to change that isn't an object
    assert.deepEqual(logic.mergeSettings("{ broken", true, purr({ radius: 4 })),
        { ok: false, text: "", error: "isn't valid JSON" })
    assert.deepEqual(logic.mergeSettings(JSON.stringify({ [addon]: "blue" }), true, purr({ radius: 4 })),
        { ok: false, text: "", error: 'has a "avodahrwx.purrlescence" that isn\'t an object' })
})

test("gathering the author's items and the addons' offers", () => {
    const own = { label: "Weekday", addon: "john.clock", key: "weekday", type: "toggle", default: true }
    const units = { label: "Units", key: "units", type: "choice", default: "metric", choices: ["metric", "imperial"] }
    const city = { section: "Place", label: "City", key: "city", type: "choice", default: "a", choices: ["a", "b"] }
    const offers = [
        { addon: "john.weather", title: "Weather", items: [units, { ...city, addon: "someone.else" }] },
        { addon: "john.clock", title: "Clock", items: [{ label: "Weekday", key: "weekday", type: "toggle",
            default: false }, { label: "Seconds", key: "seconds", type: "toggle", default: false }] },
        // The same addon again, from another bar
        { addon: "john.weather", title: "Weather", items: [units] },
    ]
    const { items, names } = logic.gatherItems([own], offers)
    assert.deepEqual(items.map(item => item.addon + "/" + item.key),
        ["john.clock/weekday", "john.weather/units", "john.weather/city", "john.clock/seconds"])
    // The addon's title heads its first item; an item with its own section keeps it
    assert.deepEqual(items.map(item => item.section), [undefined, "Weather", "Place", "Clock"])
    assert.deepEqual(names, ["Item 1", "john.weather item 1", "john.weather item 2", "john.clock item 2"])
    // The offers themselves aren't changed
    assert.equal(units.addon, undefined)
    const { entries, problems } = logic.checkEntries(items, names)
    assert.deepEqual(problems, [])
    assert.equal(entries.length, 4)
})

test("gathering: broken offers are skipped, broken items named by their addon", () => {
    const { items, names } = logic.gatherItems(undefined,
        [null, { title: "No id", items: [] }, { addon: "john.weather", items: "none" },
         { addon: "john.clock", items: [{ label: "Bad", key: "x", type: "text", default: "" }] }])
    assert.equal(items.length, 1)
    assert.equal(items[0].section, "john.clock")
    const { problems } = logic.checkEntries(items, names)
    assert.match(problems[0], /^john\.clock item 1 \(Bad\) has type "text"/)
})

test("saved sections that no addon reloads", () => {
    assert.deepEqual(logic.uncovered(["a", "b"], ["b", "c"]), ["a"])
    assert.deepEqual(logic.uncovered(["a"], ["a"]), [])
})

test("groups: rows before the first heading form an untitled group", () => {
    const groups = logic.groupEntries([entry(border), entry(corners), entry(seconds)])
    assert.deepEqual(groups.map(g => g.title), ["", "Bar"])
    assert.deepEqual(groups.map(g => g.entries.map(e => e.key)), [["barBorder"], ["radius", "seconds"]])
})

test("groups: no headings give one untitled group", () => {
    const groups = logic.groupEntries([entry(border), entry(flavor)])
    assert.deepEqual(groups.map(g => g.title), [""])
    assert.equal(groups[0].entries.length, 2)
})

test("groups: each heading starts a group, even a repeated one", () => {
    const a = entry({ ...border, section: "Theme" })
    const b = entry({ ...flavor, section: "Bar" })
    const c = entry({ ...corners, section: "Theme" })
    const groups = logic.groupEntries([a, b, c])
    assert.deepEqual(groups.map(g => g.title), ["Theme", "Bar", "Theme"])
    assert.deepEqual(groups.map(g => g.entries.length), [1, 1, 1])
})

test("groups: an empty list gives no groups", () => {
    assert.deepEqual(logic.groupEntries([]), [])
})

test("changed rows are counted by entry id in pending", () => {
    const rows = [entry(border), entry(flavor), entry(corners)]
    assert.equal(logic.changedCount(rows, {}), 0)
    assert.equal(logic.changedCount(rows, { [rows[1].id]: "mocha" }), 1)
    assert.equal(logic.changedCount(rows, { [rows[0].id]: "none", [rows[1].id]: "mocha", [rows[2].id]: 4 }), 3)
    assert.equal(logic.changedCount(rows, { "someone.else/key": 1 }), 0)
})

test("open sections: only true and false values of a JSON object are kept", () => {
    assert.deepEqual(logic.parseOpenSections(""), {})
    assert.deepEqual(logic.parseOpenSections("{ not json"), {})
    assert.deepEqual(logic.parseOpenSections("[true]"), {})
    assert.deepEqual(logic.parseOpenSections("null"), {})
    assert.deepEqual(logic.parseOpenSections('{ "Bar": true, "Theme": false }'), { Bar: true, Theme: false })
    assert.deepEqual(logic.parseOpenSections('{ "Bar": "yes", "Clock": 1, "Theme": true }'), { Theme: true })
})

test("open sections: saved state wins; otherwise only the first section with nothing above it opens", () => {
    assert.equal(logic.sectionOpen({}, "Bar", true), true)
    assert.equal(logic.sectionOpen({}, "Bar", false), false)
    assert.equal(logic.sectionOpen({ Bar: false }, "Bar", true), false)
    assert.equal(logic.sectionOpen({ Bar: true }, "Bar", false), true)
    assert.equal(logic.sectionOpen({ Theme: true }, "Bar", true), true)
})

test("owned sections: an offer with owner true brings its addon's values; others and repeats are left out", () => {
    const owned = logic.ownedSections([
        { addon: "john.weather", owner: true, values: { units: "imperial" }, items: [] },
        { addon: "john.weather", owner: true, values: { units: "metric" }, items: [] },
        { addon: "john.ocean", items: [] },
        { addon: "john.clock", owner: false, values: { seconds: true } },
        null,
    ])
    assert.deepEqual(owned, { "john.weather": { ok: true, values: { units: "imperial" }, error: "" } })
})

test("owned sections: values that aren't an object can't be read", () => {
    for (const values of [undefined, null, "text", [1], 3]) {
        const owned = logic.ownedSections([{ addon: "john.weather", owner: true, values }])
        assert.deepEqual(owned["john.weather"], { ok: false, values: {}, error: "can't be read" })
    }
})

test("source: an addon that keeps its own settings is read from them, any other from its section of the file", () => {
    const file = logic.parseSettings('{ "john.weather": { "units": "metric" }, "john.ocean": { "accent": "blue" } }')
    const owned = logic.ownedSections([{ addon: "john.weather", owner: true, values: { units: "imperial" } }])
    assert.deepEqual(logic.sourceOf(file, owned, "john.weather").values, { units: "imperial" })
    assert.deepEqual(logic.sourceOf(file, owned, "john.ocean").values, { accent: "blue" })
    // A broken settings file doesn't stop an addon that keeps its own settings
    const broken = logic.parseSettings("{ not json", true)
    assert.equal(logic.sourceOf(broken, owned, "john.weather").ok, true)
    assert.equal(logic.sourceOf(broken, owned, "john.ocean").ok, false)
})

test("split: changes for an addon that keeps its own settings go to it, as plain keys; the rest to the file", () => {
    const rows = [entry(border), entry(flavor), entry(corners)]
    const weather = entry({ label: "Units", addon: "john.weather", key: "units", type: "choice", default: "metric",
        choices: ["metric", "imperial"] })
    const pending = { [rows[0].id]: "none", [weather.id]: "metric" }
    const bySection = logic.changesBySection([...rows, weather], pending)
    const owned = logic.ownedSections([{ addon: "john.weather", owner: true, values: { units: "imperial" } }])
    const split = logic.splitChanges(bySection, owned)
    assert.deepEqual(split.owned, { "john.weather": { units: "metric" } })
    assert.deepEqual(Object.keys(split.file), [addon])
    assert.deepEqual(split.file[addon].changes, { barBorder: "none" })
    assert.deepEqual(logic.splitChanges(bySection, {}).owned, {})
})

test("numberControl picks ticks, a plain slider or a box by how many steps a number has", () => {
    assert.equal(logic.numberControl({ min: 0, max: 16, step: 2 }), "ticks")
    assert.equal(logic.numberControl({ min: 0, max: 20, step: 1 }), "ticks")
    assert.equal(logic.numberControl({ min: 30, max: 100, step: 1 }), "slider")
    assert.equal(logic.numberControl({ min: 0, max: 100, step: 1 }), "slider")
    assert.equal(logic.numberControl({ min: 10, max: 3600, step: 10 }), "box")
    assert.equal(logic.numberControl({ min: 1, max: 65535, step: 1 }), "box")
})

test("numberKeyValue moves a step, ten with Shift or a page key, and to the ends with Home and End", () => {
    const entry = { min: 0, max: 100, step: 2 }
    const key = { left: 0x01000012, up: 0x01000013, right: 0x01000014, pageDown: 0x01000017, home: 0x01000010,
                  end: 0x01000011, tab: 0x01000001 }
    assert.equal(logic.numberKeyValue(entry, 50, key.right, false), 52)
    assert.equal(logic.numberKeyValue(entry, 50, key.left, false), 48)
    assert.equal(logic.numberKeyValue(entry, 50, key.up, true), 70)
    assert.equal(logic.numberKeyValue(entry, 50, key.pageDown, false), 30)
    assert.equal(logic.numberKeyValue(entry, 95, key.up, true), 100)
    assert.equal(logic.numberKeyValue(entry, 50, key.home, false), 0)
    assert.equal(logic.numberKeyValue(entry, 50, key.end, false), 100)
    assert.equal(logic.numberKeyValue(entry, 50, key.tab, false), null)
})

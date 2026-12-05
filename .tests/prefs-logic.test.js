// The Prefs logic, run with Node: node --test .tests/*.test.js
const test = require("node:test")
const assert = require("node:assert/strict")
const path = require("node:path")

const logic = require(path.join(__dirname, "..", "prefs-logic.js"))
const file = "avodahrwx.purrlescence"
const border = { label: "Border", file, key: "barBorder", type: "choice", default: "muted",
    choices: [{ value: "none", label: "None" }, { value: "muted", label: "Muted" },
        { value: "accent", label: "Accent" }] }
const flavor = { label: "Flavor", file, key: "flavor", type: "choice", default: "auto",
    choices: ["auto", "latte", "frappe", "macchiato", "mocha"] }
const accent = { label: "Accent", file, key: "accent", type: "choice", default: "mauve",
    choices: [{ value: "mauve", color: "#cba6f7" }, { value: "blue", color: "#89b4fa" }] }
const corners = { section: "Bar", label: "Corners", file, key: "radius", type: "number", min: 0, max: 20, step: 2,
    unit: "px", default: 8 }
const seconds = { label: "Seconds", hint: "On the clock", file: "avodahrwx.clock", key: "seconds", type: "toggle",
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
        { file, key: "a", type: "toggle", default: true },
        { label: "A", file: "..\\evil", key: "a", type: "toggle", default: true },
        { label: "A", file, type: "toggle", default: true },
        { label: "A", file, key: "a", type: "text", default: "" },
        { label: "A", file, key: "a", type: "choice", choices: [], default: "x" },
        { label: "A", file, key: "a", type: "choice", choices: ["x"], default: "y" },
        { label: "A", file, key: "a", type: "choice", choices: [{ value: {} }], default: "x" },
        { label: "A", file, key: "a", type: "toggle", default: "yes" },
        { label: "A", file, key: "a", type: "number", min: 0, max: 10, default: 5 },
        { label: "A", file, key: "a", type: "number", min: 10, max: 0, step: 1, default: 5 },
        { label: "A", file, key: "a", type: "number", min: 0, max: 10, step: 1, default: 11 },
    ]
    const { entries, problems } = logic.checkEntries(broken)
    assert.equal(entries.length, 0)
    assert.equal(problems.length, broken.length)
    assert.match(problems[1], /^Item 2 needs a label/)
    assert.match(problems[2], /^Item 3 \(A\) needs a file/)
    assert.match(problems[4], /must be choice, toggle or number/)
})

test("entries: a second item with the same file and key is left out", () => {
    const { entries, problems } = logic.checkEntries([border, { ...border, label: "Again" }])
    assert.equal(entries.length, 1)
    assert.match(problems[0], /^Item 2 \(Again\) has the same file and key/)
})

test("entries: items that aren't a list make no entries", () => {
    assert.deepEqual(logic.checkEntries(undefined), { entries: [], problems: [] })
})

test("an existing file with no text is unreadable, so it is refused", () => {
    const refused = "is empty or couldn't be read"
    assert.deepEqual(logic.parseSettings("", true), { ok: false, values: {}, error: refused })
    assert.deepEqual(logic.parseSettings(" \n", true), { ok: false, values: {}, error: refused })
    assert.deepEqual(logic.mergeSettings("", true, { radius: 4 }, { radius: 8 }),
        { ok: false, text: "", error: refused })
    assert.deepEqual(logic.parseSettings("", false), { ok: true, values: {}, error: "" })
    assert.deepEqual(logic.mergeSettings("", false, { radius: 4 }, { radius: 8 }),
        { ok: true, text: '{\n  "radius": 4\n}\n', error: "" })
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

test("a file's value, or the default when it doesn't fit", () => {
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

test("pending changes grouped by file", () => {
    const { entries } = logic.checkEntries([border, corners, seconds])
    const pending = { "avodahrwx.purrlescence/barBorder": "accent", "avodahrwx.clock/seconds": true }
    assert.deepEqual(logic.changesByFile(entries, pending), {
        "avodahrwx.purrlescence": { changes: { barBorder: "accent" }, defaults: { barBorder: "muted" } },
        "avodahrwx.clock": { changes: { seconds: true }, defaults: { seconds: false } },
    })
    assert.deepEqual(logic.changesByFile(entries, {}), {})
})

test("merging changes into a file", () => {
    const defaults = { barBorder: "muted", radius: 8 }
    assert.deepEqual(logic.mergeSettings("", false, { barBorder: "accent" }, defaults),
        { ok: true, text: '{\n  "barBorder": "accent"\n}\n', error: "" })
    assert.deepEqual(
        logic.mergeSettings('{ "accent": "blue", "barBorder": "none" }', true, { barBorder: "muted" }, defaults),
        { ok: true, text: '{\n  "accent": "blue"\n}\n', error: "" })
    assert.deepEqual(logic.mergeSettings('{ "radius": 4 }', true, { radius: 8 }, defaults),
        { ok: true, text: "{}\n", error: "" })
    assert.deepEqual(logic.mergeSettings("{ broken", true, { radius: 4 }, defaults),
        { ok: false, text: "", error: "isn't valid JSON" })
})

test("saved files that no bar reloads", () => {
    assert.deepEqual(logic.uncovered(["a", "b"], ["b", "c"]), ["a"])
    assert.deepEqual(logic.uncovered(["a"], ["a"]), [])
})

// The rules behind the Preferences widget: checking the author's entries, reading settings files and merging changes
// into them. Plain JavaScript: QML imports it with `import "preferences-logic.js" as Logic`, and Node loads it for the
// tests.

var TYPES = ["choice", "toggle", "number"]
// A choice with up to this many options is a row of buttons; more make a dropdown
var MAX_BUTTONS = 4
// An addon id names a file, so it may hold only these characters
var FILE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value)
}

function isPlain(value) {
    return typeof value === "string" || typeof value === "boolean" || (typeof value === "number" && isFinite(value))
}

function isText(value) {
    return typeof value === "string" && value.trim() !== ""
}

function isNumber(value) {
    return typeof value === "number" && isFinite(value)
}

function has(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key)
}

// A choice as { value, label, color }; a plain value is its own label
function normalizeChoice(choice) {
    if (!isObject(choice))
        return { value: choice, label: String(choice), color: "" }
    return {
        value: choice.value,
        label: choice.label !== undefined ? String(choice.label) : String(choice.value),
        color: choice.color !== undefined && choice.color !== null ? String(choice.color) : "",
    }
}

// Why an item can't be an entry, or "" when it can
function itemProblem(item) {
    if (!isObject(item))
        return "isn't an object"
    if (!isText(item.label))
        return "needs a label"
    if (!isText(item.file) || !FILE_ID.test(item.file))
        return "needs a file: an addon id such as avodahrwx.purrlescence"
    if (!isText(item.key))
        return "needs a key"
    if (TYPES.indexOf(item.type) < 0)
        return "has type " + JSON.stringify(item.type) + ", but it must be choice, toggle or number"
    if (item.type === "choice") {
        if (!Array.isArray(item.choices) || item.choices.length === 0)
            return "needs choices"
        var values = item.choices.map(function (choice) { return normalizeChoice(choice).value })
        if (!values.every(isPlain))
            return "has a choice whose value isn't text, a number or true or false"
        if (values.indexOf(item.default) < 0)
            return "has a default that isn't one of its choices"
    } else if (item.type === "toggle") {
        if (typeof item.default !== "boolean")
            return "needs a default of true or false"
    } else {
        if (!isNumber(item.min) || !isNumber(item.max) || !isNumber(item.step))
            return "needs min, max and step as numbers"
        if (item.min >= item.max || item.step <= 0)
            return "needs min below max, and a step above 0"
        if (!isNumber(item.default) || item.default < item.min || item.default > item.max)
            return "needs a default number from min to max"
    }
    return ""
}

function makeEntry(item) {
    var choices = item.type === "choice" ? item.choices.map(normalizeChoice) : []
    var style = item.type
    if (item.type === "choice") {
        var colored = choices.some(function (choice) { return choice.color !== "" })
        style = colored ? "swatches" : choices.length <= MAX_BUTTONS ? "buttons" : "dropdown"
    }
    var number = item.type === "number"
    return {
        id: item.file + "/" + item.key,
        label: item.label,
        file: item.file,
        key: item.key,
        type: item.type,
        default: item.default,
        section: isText(item.section) ? item.section : "",
        hint: isText(item.hint) ? item.hint : "",
        choices: choices,
        min: number ? item.min : 0,
        max: number ? item.max : 0,
        step: number ? item.step : 0,
        unit: isText(item.unit) ? item.unit : "",
        style: style,
    }
}

// The author's items, checked. An item that breaks the rules is left out, with a line in problems saying why
function checkEntries(items) {
    var entries = []
    var problems = []
    var seen = {}
    var list = Array.isArray(items) ? items : []
    for (var i = 0; i < list.length; i++) {
        var item = list[i]
        var name = "Item " + (i + 1) + (isObject(item) && isText(item.label) ? " (" + item.label + ")" : "")
        var problem = itemProblem(item)
        if (problem === "" && has(seen, item.file + "/" + item.key))
            problem = "has the same file and key as an earlier item"
        if (problem !== "") {
            problems.push(name + " " + problem)
            continue
        }
        seen[item.file + "/" + item.key] = true
        entries.push(makeEntry(item))
    }
    return { entries: entries, problems: problems }
}

// A settings file's text as its values. No text is a file with no values when there is no file yet, and an error when
// the file exists, since a file that can't be read comes back as "". Anything but one JSON object is an error
function parseSettings(text, exists) {
    if (String(text).trim() === "") {
        if (exists === true)
            return { ok: false, values: {}, error: "is empty or couldn't be read" }
        return { ok: true, values: {}, error: "" }
    }
    var parsed
    try {
        parsed = JSON.parse(text)
    } catch (error) {
        return { ok: false, values: {}, error: "isn't valid JSON" }
    }
    if (!isObject(parsed))
        return { ok: false, values: {}, error: "should hold one JSON object" }
    return { ok: true, values: parsed, error: "" }
}

function fits(entry, value) {
    if (entry.type === "choice")
        return choiceIndex(entry, value) >= 0
    if (entry.type === "toggle")
        return typeof value === "boolean"
    return isNumber(value) && value >= entry.min && value <= entry.max
}

// The file's value when it fits the entry, otherwise the entry's default
function valueFor(entry, values) {
    return has(values, entry.key) && fits(entry, values[entry.key]) ? values[entry.key] : entry.default
}

function choiceIndex(entry, value) {
    for (var i = 0; i < entry.choices.length; i++) {
        if (entry.choices[i].value === value)
            return i
    }
    return -1
}

function choiceLabel(entry, value) {
    var index = choiceIndex(entry, value)
    return index >= 0 ? entry.choices[index].label : ""
}

function numberText(entry, value) {
    return String(value) + (entry.unit !== "" ? " " + entry.unit : "")
}

// A number on the entry's steps and inside its range, without the float noise steps like 0.1 leave
function snapNumber(entry, value) {
    var clamped = Math.min(entry.max, Math.max(entry.min, value))
    var snapped = entry.min + Math.round((clamped - entry.min) / entry.step) * entry.step
    return Number(Math.min(entry.max, snapped).toFixed(10))
}

// Pending changes, { entry id: value }, as { file: { changes: { key: value }, defaults: { key: default } } }
function changesByFile(entries, pending) {
    var result = {}
    for (var i = 0; i < entries.length; i++) {
        var entry = entries[i]
        if (!has(pending, entry.id))
            continue
        if (!has(result, entry.file))
            result[entry.file] = { changes: {}, defaults: {} }
        result[entry.file].changes[entry.key] = pending[entry.id]
        result[entry.file].defaults[entry.key] = entry.default
    }
    return result
}

// A file's text with the changes set, and keys equal to their default removed so the file keeps only real changes.
// A file that isn't one JSON object is refused, so a hand edit is never lost
function mergeSettings(text, exists, changes, defaults) {
    var parsed = parseSettings(text, exists)
    if (!parsed.ok)
        return { ok: false, text: "", error: parsed.error }
    var result = {}
    for (var key in parsed.values)
        result[key] = parsed.values[key]
    for (var name in changes) {
        if (changes[name] === defaults[name])
            delete result[name]
        else
            result[name] = changes[name]
    }
    return { ok: true, text: JSON.stringify(result, null, 2) + "\n", error: "" }
}

// The saved files that no bar's theme or layout reads
function uncovered(files, covered) {
    return files.filter(function (file) { return covered.indexOf(file) < 0 })
}

if (typeof module !== "undefined")
    module.exports = { checkEntries, parseSettings, valueFor, choiceIndex, choiceLabel, numberText, snapNumber,
        changesByFile, mergeSettings, uncovered }

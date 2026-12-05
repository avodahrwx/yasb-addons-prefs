pragma Singleton

import QtQuick

// One object for every bar: after a copy of the Preferences widget saves settings files, it tells every copy here, and
// each one has its own bar's theme and layout read them again
QtObject {
    // The files the bars' themes and layouts read, gathered while `applied` is being handled
    property var covered: []

    signal applied(var files)

    // Tells every copy which files were saved, and returns the ones some bar read again
    function announce(files: var): var {
        covered = []
        applied(files)
        return covered
    }

    function cover(files: var) {
        covered = covered.concat(files)
    }
}

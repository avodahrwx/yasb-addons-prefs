pragma Singleton

import QtQuick
import Yasb
import Yasb.Common
import "prefs-logic.js" as Logic

// One object for every bar, through which the copies of the Prefs widget on each bar work together. After one saves
// the settings file, every copy has the addons on its own bar read their sections again. Before one shows its panel,
// every copy offers the entries the addons on its bar bring. It also keeps which sections of the panel are open, in a
// file of their own, so they stay open across restarts
QtObject {
    // The sections some addon read again, gathered while `applied` is being handled
    property var covered: []
    // The addons' offers, gathered while `gathering` is being handled
    property var offers: []
    // Which panel sections are open, by heading text. Always reassigned, never changed in place, so bindings that
    // read it run again
    property var openSections: ({})
    readonly property DataFolder dataFolder: DataFolder {}
    readonly property string sectionsFile: dataFolder.file("sections.json")
    // Where the open sections were kept before YASB gave addons data folders, read when there's no file yet
    readonly property string oldSectionsFile: "%LOCALAPPDATA%\\YASB\\avodahrwx.prefs.sections.json"

    signal applied(var sections)
    signal gathering()

    // Tells every copy which sections were saved, and returns the ones some addon read again
    function announce(sections: var): var {
        covered = []
        applied(sections)
        return covered
    }

    function cover(sections: var) {
        covered = covered.concat(sections)
    }

    // Asks every copy for the offers of the addons on its bar, and returns them all, as { addon, title, items }
    function gather(): var {
        offers = []
        gathering()
        return offers
    }

    function contribute(list: var) {
        offers = offers.concat(list)
    }

    // Opens or closes the sections under one heading, and saves which are open
    function setSectionOpen(title: string, open: bool) {
        const next = Object.assign({}, openSections)
        next[title] = open
        openSections = next
        if (!FileStore.write(sectionsFile, JSON.stringify(next, null, 2) + "\n"))
            console.warn("Prefs: couldn't save which sections are open to " + sectionsFile)
    }

    Component.onCompleted: openSections = Logic.parseOpenSections(
        FileStore.exists(sectionsFile) ? FileStore.read(sectionsFile)
            : FileStore.exists(oldSectionsFile) ? FileStore.read(oldSectionsFile) : "")
}

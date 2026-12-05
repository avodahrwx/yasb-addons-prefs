pragma Singleton

import QtQuick

// One object for every bar, through which the copies of the Prefs widget on each bar work together. After one saves
// the settings file, every copy has the addons on its own bar read their sections again. Before one shows its panel,
// every copy offers the entries the addons on its bar bring
QtObject {
    // The sections some addon read again, gathered while `applied` is being handled
    property var covered: []
    // The addons' offers, gathered while `gathering` is being handled
    property var offers: []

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
}

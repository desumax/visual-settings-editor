/*
 * Copyright 2026 Morphe.
 * https://github.com/MorpheApp/morphe-patches
 *
 * See the included NOTICE file for GPLv3 Section 7 terms that apply to this code.
 */

package app.morphe.extension.youtube.visualeditor;

/**
 * Where the editor was left: its screen or search, how far down, the open card (web/js/place.js says what). Kept only in
 * memory, so it is there for the next opening and gone once YouTube restarts, whoever restarts it.
 */
final class LastPlace {
    /** As the page wrote it; "": the editor opens fresh. */
    private static String place = "";
    private static boolean menu = true;

    private LastPlace() {
    }

    /** For the page that opens now. It says it again once it stands there: one that fails on it starts fresh the next time. */
    static synchronized String take() {
        String was = place;
        clear();
        return was;
    }

    /** atMenu: the menu from its top, which is what MenuPicture has a picture of. */
    static synchronized void keep(String json, boolean atMenu) {
        place = json == null ? "" : json;
        menu = place.isEmpty() || atMenu;
    }

    static synchronized void clear() {
        place = "";
        menu = true;
    }

    /** The next opening shows the menu from its top. */
    static synchronized boolean isMenu() {
        return menu;
    }
}

/*
 * Copied from MorpheApp/morphe-patches (patches/src/main/kotlin/app/morphe/patches/youtube/shared/Constants.kt)
 * at release v2.8.0. https://github.com/MorpheApp/morphe-patches
 *
 * Without its list of YouTube versions, on purpose: the editor hooks only Morphe's own settings, so
 * it works on any version Morphe Patches does, and Morphe Manager shows Morphe's list alone.
 *
 * See the included NOTICE file for GPLv3 Section 7 terms that apply to this code.
 */

package app.morphe.patches.youtube.shared

import app.morphe.patcher.patch.ApkFileType
import app.morphe.patcher.patch.Compatibility

internal object Constants {
    val COMPATIBILITY_YOUTUBE = Compatibility(
        name = "YouTube",
        packageName = "com.google.android.youtube",
        apkFileType = ApkFileType.APK_REQUIRED,
        appIconColor = 0xFF0033,
        signatures = setOf(
            // Android 13+
            "5aad2bee6db95d17e05a08d7d1e64c10a1511879154483916b6ae6c7fd9cb0c6",
            // Android 7+
            "3d7a1223019aa39d9ea0e3436ab7c0896bfb4fb679f4de5fe7c23f326c8f994a"
        )
    )
}

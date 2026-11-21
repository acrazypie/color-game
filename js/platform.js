/* platform.js — tells the game whether it runs in a normal browser or inside
   the iOS / Android app (Capacitor). In a browser: isNative = false,
   platform = "web", and nothing else changes. Loaded before the other scripts. */
(function () {
    var cap = window.Capacitor;
    var isNative = !!(
        cap &&
        typeof cap.isNativePlatform === "function" &&
        cap.isNativePlatform()
    );
    /* "ios" | "android" | "web" */
    var platform = isNative ? cap.getPlatform() : "web";

    document.documentElement.dataset.platform = platform;

    /* Optional hooks for the app (haptics etc.). The app sets window.ColorNative
       with any of: start(), correct(), wrong(), tick(secondsLeft),
       gameOver(score, details), newBest(score). details = { reason: "time" |
       "wrong", level, maxGridSize, previousBest, isNewBest, board: { size,
       base, odd, oddIndex, tappedIndex } }. Returns whatever the hook
       returns. In a browser there is no window.ColorNative, so this does
       nothing and returns undefined. */
    function nativeHook(name) {
        var n = window.ColorNative;
        if (!n || typeof n[name] !== "function") return undefined;
        try {
            return n[name].apply(n, Array.prototype.slice.call(arguments, 1));
        } catch (e) {
            return undefined;
        }
    }

    window.ColorPlatform = {
        isNative: isNative,
        platform: platform,
        nativeHook: nativeHook,
    };
})();

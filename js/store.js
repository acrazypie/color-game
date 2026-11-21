/* store.js — the few things the game remembers (theme, lang, best score).
   In a browser this is localStorage, exactly as before. The iOS / Android app
   can set window.ColorStorage before this script runs: the same getItem /
   setItem as localStorage, plus an optional `ready` promise. Code that reads
   saved values on start-up runs inside ColorStore.whenReady(fn), which calls
   fn right away in a browser and after `ready` in the app. */
(function () {
    function backend() {
        return window.ColorStorage || window.localStorage;
    }

    var native = window.ColorStorage;
    var ready =
        native && native.ready
            ? Promise.resolve(native.ready).catch(function () {})
            : null;

    window.ColorStore = {
        get: function (key) {
            try {
                return backend().getItem(key);
            } catch (e) {
                return null;
            }
        },
        set: function (key, value) {
            try {
                backend().setItem(key, String(value));
            } catch (e) {}
        },
        whenReady: function (fn) {
            if (ready) ready.then(fn);
            else fn();
        },
    };
})();

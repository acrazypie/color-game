/* The initial theme is set by the inline script in <head> (saved choice, else system).
   The switch is instant: no animation (handoff §5). */
function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    window.ColorStore.set("theme", theme);
}

/* In the app, saved values arrive a moment later than the <head> script ran
   (it reads a localStorage copy): re-apply the saved theme if it differs.
   In a browser this finds the same theme and changes nothing. */
window.ColorStore.whenReady(() => {
    const saved = window.ColorStore.get("theme");
    if (
        (saved === "light" || saved === "dark") &&
        saved !== document.documentElement.getAttribute("data-theme")
    ) {
        document.documentElement.setAttribute("data-theme", saved);
    }
});

function toggleTheme() {
    const current =
        document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
}

document
    .getElementById("theme-toggle")
    .addEventListener("click", toggleTheme);

const SUPPORTED_LANGS = ["en", "it", "fr", "de", "es", "ja"];

document.addEventListener("DOMContentLoaded", () => {
    const langToggle = document.getElementById("lang-toggle");
    const langMenu = document.getElementById("lang-menu");

    if (!langToggle || !langMenu) return;

    const setOpen = (open) => {
        langMenu.classList.toggle("show", open);
        langToggle.setAttribute("aria-expanded", String(open));
    };

    // --- Toggle dropdown ---
    langToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        setOpen(!langMenu.classList.contains("show"));
    });

    // --- Close when clicking outside or pressing Escape ---
    document.addEventListener("click", (e) => {
        if (!langMenu.contains(e.target) && !langToggle.contains(e.target)) {
            setOpen(false);
        }
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setOpen(false);
    });

    // --- Handle language click ---
    langMenu.querySelectorAll("li").forEach((item) => {
        const choose = () => {
            setLanguage(item.dataset.lang);
            setOpen(false);
            langToggle.focus();
        };
        item.addEventListener("click", choose);
        item.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                choose();
            }
        });
    });

    // --- Apply saved language on load (once the app's storage is ready) ---
    window.ColorStore.whenReady(() => {
        const savedLang = window.ColorStore.get("lang");
        const browserLang = (navigator.language || "en").split("-")[0];
        setLanguage(
            SUPPORTED_LANGS.includes(savedLang)
                ? savedLang
                : SUPPORTED_LANGS.includes(browserLang)
                  ? browserLang
                  : "en",
        );
    });
});

// --- Set language globally ---
async function setLanguage(lang) {
    window.ColorStore.set("lang", lang);
    document.documentElement.setAttribute("lang", lang);

    const current = document.getElementById("lang-current");
    if (current) current.textContent = lang.toUpperCase();
    document.querySelectorAll("#lang-menu li").forEach((li) => {
        li.classList.toggle("active", li.dataset.lang === lang);
    });

    try {
        const response = await fetch(`/lang/${lang}.json`);
        if (!response.ok) throw new Error(`Missing ${lang}.json`);
        applyTranslations(await response.json());
    } catch (error) {
        console.error("Translation load failed:", error);
    }
}

// --- Apply text to all elements with [data-i18n] ---
function applyTranslations(translations) {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        if (translations[key]) {
            if (el.tagName === "INPUT") {
                el.placeholder = translations[key];
            } else {
                el.textContent = translations[key];
            }
        }
    });
}

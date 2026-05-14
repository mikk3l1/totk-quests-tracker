const STORAGE_KEY = "totk.questProgress.v1";
const THEME_STORAGE_KEY = "totk.theme.v1";

const quests = Array.isArray(window.__QUESTS__) ? window.__QUESTS__ : [];

const elements = {
    searchInput: document.getElementById("searchInput"),
    typeFilter: document.getElementById("typeFilter"),
    regionFilter: document.getElementById("regionFilter"),
    statusFilter: document.getElementById("statusFilter"),
    completeVisibleButton: document.getElementById("completeVisibleButton"),
    resetVisibleButton: document.getElementById("resetVisibleButton"),
    clearAllButton: document.getElementById("clearAllButton"),
    themeToggle: document.getElementById("themeToggle"),
    statsGrid: document.getElementById("statsGrid"),
    resultsSummary: document.getElementById("resultsSummary"),
    questList: document.getElementById("questList"),
    heroCompleted: document.getElementById("heroCompleted"),
    heroPercent: document.getElementById("heroPercent"),
    heroBarFill: document.getElementById("heroBarFill")
};

const state = {
    search: "",
    type: "all",
    region: "all",
    status: "all",
    progress: loadProgress(),
    theme: loadTheme()
};

initialize();

function initialize() {
    applyTheme();

    if (!quests.length) {
        renderMissingData();
        return;
    }

    populateSelect(elements.typeFilter, uniqueValues(quests.map((quest) => quest.type)), "All quest types");
    populateSelect(elements.regionFilter, uniqueValues(quests.map((quest) => quest.region)), "All regions");

    elements.searchInput.addEventListener("input", (event) => {
        state.search = event.target.value.trim().toLowerCase();
        render();
    });

    elements.typeFilter.addEventListener("change", (event) => {
        state.type = event.target.value;
        render();
    });

    elements.regionFilter.addEventListener("change", (event) => {
        state.region = event.target.value;
        render();
    });

    elements.statusFilter.addEventListener("change", (event) => {
        state.status = event.target.value;
        render();
    });

    elements.completeVisibleButton.addEventListener("click", () => {
        const visible = getFilteredQuests();
        visible.forEach((quest) => {
            state.progress[quest.id] = true;
        });
        persistProgress();
        render();
    });

    elements.resetVisibleButton.addEventListener("click", () => {
        const visible = getFilteredQuests();
        visible.forEach((quest) => {
            delete state.progress[quest.id];
        });
        persistProgress();
        render();
    });

    elements.clearAllButton.addEventListener("click", () => {
        if (!window.confirm("Clear every saved quest checkmark?")) {
            return;
        }

        state.progress = {};
        persistProgress();
        render();
    });

    elements.themeToggle.addEventListener("click", () => {
        state.theme = state.theme === "dark" ? "light" : "dark";
        persistTheme();
        applyTheme();
    });

    render();
}

function applyTheme() {
    document.body.dataset.theme = state.theme;
    elements.themeToggle.textContent = state.theme === "dark" ? "Light mode" : "Dark mode";
    elements.themeToggle.setAttribute("aria-pressed", String(state.theme === "dark"));
}

function populateSelect(select, values, allLabel) {
    const options = [
        '<option value="all">' + allLabel + "</option>",
        ...values.map((value) => '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + "</option>")
    ];

    select.innerHTML = options.join("");
}

function uniqueValues(values) {
    return [...new Set(values.filter(Boolean))].sort((left, right) => left.localeCompare(right));
}

function getFilteredQuests() {
    return quests.filter((quest) => {
        const isComplete = Boolean(state.progress[quest.id]);
        const matchesSearch = !state.search || [quest.name, quest.questGiver, quest.location, quest.description, quest.type]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(state.search));
        const matchesType = state.type === "all" || quest.type === state.type;
        const matchesRegion = state.region === "all" || quest.region === state.region;
        const matchesStatus = state.status === "all"
            || (state.status === "done" && isComplete)
            || (state.status === "open" && !isComplete);

        return matchesSearch && matchesType && matchesRegion && matchesStatus;
    });
}

function render() {
    const filtered = getFilteredQuests();
    renderHero(filtered);
    renderStats(filtered);
    renderSummary(filtered);
    renderQuestList(filtered);
}

function renderHero(filtered) {
    const completedCount = quests.filter((quest) => state.progress[quest.id]).length;
    const percentage = quests.length ? Math.round((completedCount / quests.length) * 100) : 0;

    elements.heroCompleted.textContent = completedCount + " / " + quests.length;
    elements.heroPercent.textContent = percentage + "%";
    elements.heroBarFill.style.width = percentage + "%";

    elements.completeVisibleButton.disabled = filtered.length === 0;
    elements.resetVisibleButton.disabled = filtered.length === 0;
    elements.clearAllButton.disabled = completedCount === 0;
}

function renderStats(filtered) {
    const types = uniqueValues(quests.map((quest) => quest.type));
    const cards = types.map((type) => {
        const typeTotal = quests.filter((quest) => quest.type === type).length;
        const typeDone = quests.filter((quest) => quest.type === type && state.progress[quest.id]).length;
        const visibleCount = filtered.filter((quest) => quest.type === type).length;

        return [
            '<article class="stat-card">',
            '<h3>' + escapeHtml(type) + '</h3>',
            '<span class="stat-card__value">' + typeDone + ' / ' + typeTotal + '</span>',
            '<span class="stat-card__meta">' + visibleCount + ' visible with current filters</span>',
            '</article>'
        ].join("");
    });

    elements.statsGrid.innerHTML = cards.join("");
}

function renderSummary(filtered) {
    const visibleDone = filtered.filter((quest) => state.progress[quest.id]).length;
    elements.resultsSummary.textContent = filtered.length
        ? visibleDone + " of " + filtered.length + " visible quests completed"
        : "No quests match the current filters.";
}

function renderQuestList(filtered) {
    if (!filtered.length) {
        elements.questList.innerHTML = [
            '<div class="empty-state">',
            '<h3>No matching quests</h3>',
            '<p>Try clearing a filter or broadening your search.</p>',
            '</div>'
        ].join("");
        return;
    }

    elements.questList.innerHTML = filtered.map((quest) => {
        const isComplete = Boolean(state.progress[quest.id]);
        const primaryPill = quest.type;
        const secondaryPills = [
            quest.region,
            quest.questGiver ? 'Giver: ' + quest.questGiver : '',
            quest.location ? 'Location: ' + quest.location : '',
            quest.shrine && quest.shrine !== '-' ? 'Shrine: ' + quest.shrine : ''
        ].filter(Boolean);

        return [
            '<article class="quest-card' + (isComplete ? ' is-complete' : '') + '" data-quest-id="' + escapeHtml(quest.id) + '">',
            '<div class="quest-card__top">',
            '<input class="quest-card__check" type="checkbox" aria-label="Mark ' + escapeHtml(quest.name) + ' complete" ' + (isComplete ? 'checked' : '') + '>',
            '<div>',
            '<div class="quest-card__title-row">',
            '<h3 class="quest-card__title">' + escapeHtml(quest.name) + '</h3>',
            '<div class="badge-list">',
            '<span class="badge">#' + escapeHtml(String(quest.sortOrder)) + '</span>',
            '</div>',
            '</div>',
            '<div class="meta-list">',
            '<span class="meta-pill meta-pill--primary">' + escapeHtml(primaryPill) + '</span>',
            (secondaryPills.length ? [
                '<details class="meta-list__details">',
                '<summary class="meta-list__summary">Show more</summary>',
                '<div class="meta-list meta-list--secondary">',
                secondaryPills.map((pill) => '<span class="meta-pill">' + escapeHtml(pill) + '</span>').join(''),
                '</div>',
                '</details>'
            ].join('') : ''),
            '</div>',
            (quest.description ? [
                '<details class="quest-card__details">',
                '<summary class="quest-card__summary">Quest notes</summary>',
                '<p class="quest-card__description">' + escapeHtml(quest.description) + '</p>',
                '</details>'
            ].join('') : ''),
            '</div>',
            '</div>',
            '</article>'
        ].join("");
    }).join("");

    elements.questList.querySelectorAll(".quest-card__check").forEach((checkbox) => {
        checkbox.addEventListener("change", (event) => {
            const card = event.target.closest(".quest-card");
            const questId = card?.dataset.questId;

            if (!questId) {
                return;
            }

            if (event.target.checked) {
                state.progress[questId] = true;
            } else {
                delete state.progress[questId];
            }

            persistProgress();
            render();
        });
    });
}

function renderMissingData() {
    elements.statsGrid.innerHTML = "";
    elements.resultsSummary.textContent = "Quest data is missing.";
    elements.questList.innerHTML = [
        '<div class="empty-state">',
        '<h3>Quest data not found</h3>',
        '<p>Run the PowerShell build script in the scripts folder to generate the local quest dataset.</p>',
        '</div>'
    ].join("");
}

function loadProgress() {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (error) {
        console.warn("Unable to read saved quest progress.", error);
        return {};
    }
}

function loadTheme() {
    try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === "light" || stored === "dark") {
            return stored;
        }
    } catch (error) {
        console.warn("Unable to read saved theme.", error);
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function persistProgress() {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
}

function persistTheme() {
    window.localStorage.setItem(THEME_STORAGE_KEY, state.theme);
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
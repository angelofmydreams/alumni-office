/* Colleges and programs: keeps the list current, and lets the Head change it. */
(function () {
    const db = window.AlumniCloud;
    const $ = id => document.getElementById(id);
    const esc = value => AlumniHtml.escape(value);
    const units = () => window.AlumniData.deliveryUnits;
    const short = name => name.replace(/\s*\([^)]*\)\s*$/, "");

    // What to show again after the reload: {} or { open: "college name" }.
    const flag = value => { try { sessionStorage.setItem("alumniReload", JSON.stringify(value)); } catch (error) { /* only the cover is lost */ } };

    // Reload once when the saved list differs from the one the page was built with.
    async function sync(back = {}) {
        const { data, error } = await db.from("academic_units").select("name, programs").order("position");
        if (error || !data?.length) return false; // table not set up yet: keep the built-in list
        const list = data.map(row => ({ name: row.name, programs: row.programs }));
        if (JSON.stringify(list) === JSON.stringify(units())) return false;
        try { localStorage.setItem("alumniUnits", JSON.stringify(list)); } catch (error) { return false; }
        flag(back);
        location.reload();
        return true;
    }

    async function change(action, unit, program = null, newName = null) {
        const { error } = await db.rpc("manage_units", { action, unit, program, new_name: newName });
        if (error) return showNotification("Not Saved", error.message, "error");
        const open = action === "rename_unit" ? newName : unit;
        if (!await sync({ saved: true, open })) render();
    }

    // After the reload, go back to where the Head was.
    document.addEventListener("alumni:restored", () => {
        let back = null;
        try { back = JSON.parse(sessionStorage.getItem("alumniReload")); sessionStorage.removeItem("alumniReload"); } catch (error) { /* stay put */ }
        if (back?.saved && !$("app").classList.contains("hidden")) {
            document.querySelector('[data-page="manageUnits"]').click();
            render();
            const card = [...$("unitList").children].find(el => el.dataset.unit === back.open);
            if (card) card.open = true;
            showNotification("Saved", "The list has been updated.");
        }
        document.documentElement.classList.remove("units-reloading");
    });

    function render() {
        const button = (action, label, icon, program = "") =>
            `<button type="button" class="btn btn-outline btn-sm" data-action="${action}" data-program="${esc(program)}"><i class="fa-solid ${icon}" aria-hidden="true"></i> ${label}</button>`;
        const open = new Set([...$("unitList").querySelectorAll("details[open]")].map(el => el.dataset.unit));
        $("unitList").innerHTML = units().map(u => `<details class="card unit-card" data-unit="${esc(u.name)}"${open.has(u.name) ? " open" : ""}>
            <summary><strong>${esc(u.name)}</strong><span>${u.programs.length} program${u.programs.length === 1 ? "" : "s"}</span></summary>
            <div class="unit-body">
                <div class="unit-tools">${button("rename_unit", "Rename college", "fa-pen")}${button("remove_unit", "Remove", "fa-trash")}</div>
                <ul>${u.programs.map(p => `<li><span>${esc(p)}</span>${button("rename_program", "Rename", "fa-pen", p)}${button("remove_program", "Remove", "fa-trash", p)}</li>`).join("")}</ul>
                <form class="unit-new-program"><input name="program" maxlength="150" placeholder="New program name" aria-label="New program name" required>
                    <button type="submit" class="btn btn-primary btn-sm">Add program</button></form>
            </div></details>`).join("");
    }

    function surveyOptions() {
        const select = $("surveyRespondentCollege");
        if (!select) return;
        select.length = 1; // keep the placeholder
        units().forEach(u => select.add(new Option(short(u.name), short(u.name))));
        select.add(new Option("Other / Visitor", "Other / Visitor"));
    }

    document.addEventListener("DOMContentLoaded", () => {
        surveyOptions();
        sync();
        document.querySelectorAll('[data-page="manageUnits"]').forEach(el => el.addEventListener("click", async () => { if (!await sync()) render(); }));

        $("newUnitForm").addEventListener("submit", async event => {
            event.preventDefault();
            const name = $("newUnitName").value.trim();
            if (name) await change("add_unit", name);
            $("newUnitForm").reset();
        });
        $("unitList").addEventListener("submit", event => {
            event.preventDefault();
            const name = event.target.elements.program.value.trim();
            if (name) change("add_program", event.target.closest("[data-unit]").dataset.unit, name);
        });
        $("unitList").addEventListener("click", event => {
            const button = event.target.closest("[data-action]");
            if (!button) return;
            const { action, program } = button.dataset, unit = button.closest("[data-unit]").dataset.unit;
            const current = program || unit;
            if (action.startsWith("rename")) {
                const name = prompt(`New name for "${current}". Existing records will use the new name too.`, current)?.trim();
                if (name && name !== current) change(action, unit, program || null, name);
            } else if (confirm(`Remove "${current}"?`)) {
                change(action, unit, program || null);
            }
        });
    });
})();

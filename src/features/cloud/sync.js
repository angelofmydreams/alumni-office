/* Employability reports in the database, and the Head's coordinator accounts. */
(function () {
    const db = window.AlumniCloud;
    const $ = id => document.getElementById(id);
    const esc = value => AlumniHtml.escape(value);
    const setRecords = records => {
        alumniEmployabilityRecords.splice(0, alumniEmployabilityRecords.length, ...records);
        saveData();
    };

    // The access rules return only what this user may see.
    async function load() {
        await AlumniRecords.load();
        const { data, error } = await db.from("employability_reports").select("*");
        if (error) return showNotification("Reports Not Loaded", error.message, "error");
        setRecords(data.map(row => ({ ...row.answers, alumniAccountId: row.alumni_id })));
    }

    async function saveReport(record, alumni) {
        const { error } = await db.from("employability_reports").upsert({
            alumni_id: alumni.id, delivery_unit: alumni.deliveryUnit, program: alumni.program,
            batch_year: Number(alumni.graduationYear), answers: record, updated_at: new Date().toISOString()
        });
        if (!error) return true;
        await load();
        showNotification("Report Not Saved", error.message, "error");
        return false;
    }

    async function listCoordinators() {
        const { data, error } = await db.from("profiles").select("*").eq("role", "coordinator");
        $("coordinatorRows").innerHTML = error || !data.length
            ? `<tr><td colspan="4" class="review-empty">${error ? esc(error.message) : "No coordinators yet."}</td></tr>`
            : data.map(c => `<tr><td>${esc(c.full_name)}</td><td>${esc(c.email || "")}</td><td>${esc(c.delivery_unit)}</td>
                <td><button type="button" class="btn btn-outline btn-sm" data-remove="${esc(c.id)}">Remove</button></td></tr>`).join("");
    }

    async function call(body) {
        const { data, error } = await db.functions.invoke("coordinator-accounts", { body });
        if (!error) return data;
        const detail = await error.context?.json?.().catch(() => null);
        throw new Error(detail?.error || error.message);
    }

    document.addEventListener("DOMContentLoaded", () => {
        const unit = $("coordinatorUnit");
        (window.AlumniData.deliveryUnits || []).forEach(u => unit.add(new Option(u.name, u.name)));
        document.querySelectorAll('[data-page="coordinatorAccounts"]').forEach(el => el.addEventListener("click", listCoordinators));

        $("newCoordinatorForm").addEventListener("submit", async event => {
            event.preventDefault();
            const form = event.currentTarget, button = form.querySelector("[type=submit]");
            button.disabled = true;
            try {
                await call({ name: $("coordinatorName").value, email: $("coordinatorEmail").value,
                    unit: unit.value, password: $("coordinatorPassword").value });
                form.reset();
                showNotification("Coordinator Added", "Give them the email and temporary password.");
                await listCoordinators();
            } catch (error) {
                showNotification("Not Added", error.message, "error");
            } finally {
                button.disabled = false;
            }
        });

        // Two clicks to remove, so a slip does not delete an account.
        $("coordinatorRows").addEventListener("click", async event => {
            const button = event.target.closest("[data-remove]");
            if (!button) return;
            if (!button.dataset.sure) {
                button.dataset.sure = "1";
                button.textContent = "Click again to remove";
                return;
            }
            try {
                await call({ action: "remove", id: button.dataset.remove });
                await listCoordinators();
            } catch (error) {
                showNotification("Not Removed", error.message, "error");
            }
        });
    });

    window.AlumniSync = Object.freeze({ load, saveReport, clear: () => { AlumniRecords.clear(); setRecords([]); } });
})();

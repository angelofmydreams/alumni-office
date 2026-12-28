/* Privacy notice (draft for the Data Protection Officer) and the Head's backup download. */
(function () {
    const db = window.AlumniCloud;
    const contact = "alumniaffairs.ucn.edu.ph for your concern";
    const retention = "Kept for the office's records.";
    const notice = [
        ["Who collects your data", "The Alumni Affairs Office of the University of Camarines Norte."],
        ["What we collect", "Name, birth date, sex, contact number, email, address, academic details, proof of graduation, employment information and survey answers."],
        ["Why", "To verify alumni, monitor employability, prepare institutional reports and send alumni announcements."],
        ["Who can see it", "The Alumni Affairs Head and the Coordinator of your college. Reports for others use totals only."],
        ["Where it is stored", "On Supabase cloud servers in Singapore. If email notices are on, your email address passes through the email provider."],
        ["How long", retention],
        ["Your rights", `Under Republic Act No. 10173 you may ask to see, correct or delete your data, object to its use, or complain to the National Privacy Commission. Contact ${contact}.`]
    ];

    function show() {
        const modal = document.createElement("div");
        modal.className = "modal show active";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-label", "Privacy notice");
        modal.innerHTML = `<div class="modal-content privacy"><div class="modal-header"><h2>Privacy Notice</h2>
            <button type="button" class="modal-close" aria-label="Close">&times;</button></div>
            <div class="modal-body">${notice.map(([title, text]) => `<h4>${title}</h4><p>${AlumniHtml.escape(text)}</p>`).join("")}</div></div>`;
        modal.querySelector(".modal-close").addEventListener("click", () => modal.remove());
        document.body.append(modal);
    }

    async function allRows(table) {
        const rows = [];
        for (let from = 0; ; from += 1000) {
            const { data, error } = await db.from(table).select("*").range(from, from + 999);
            if (error) throw new Error(`${table}: ${error.message}`);
            rows.push(...data);
            if (data.length < 1000) return rows;
        }
    }

    async function backup() {
        try {
            const tables = ["profiles", "alumni", "employability_reports", "employability_history", "office_records",
                "survey_responses", "announcements", "activity_logs"];
            const result = {};
            for (const table of tables) result[table] = await allRows(table);
            const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }));
            Object.assign(document.createElement("a"), { href: url, download: `alumni-backup-${new Date().toISOString().slice(0, 10)}.json` }).click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            showNotification("Backup Downloaded", "Keep it in a secure place. Uploaded files are not included.");
        } catch (error) {
            showNotification("Backup Failed", error.message, "error");
        }
    }

    const button = (text, className, action) => {
        const el = Object.assign(document.createElement("button"), { type: "button", className, textContent: text });
        el.addEventListener("click", action);
        return el;
    };

    document.addEventListener("DOMContentLoaded", () => {
        document.getElementById("loginForm").append(button("Privacy notice", "link-button", show));
        document.getElementById("regPrivacyConsent").closest("label, div").after(button("Read the privacy notice", "link-button", show));
        document.querySelector("#activityLogs .page-heading").after(button("Download backup", "btn btn-outline backup-button", backup));
    });
})();

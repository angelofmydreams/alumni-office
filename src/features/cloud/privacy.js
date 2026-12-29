/* Privacy notice (draft for the Data Protection Officer) and the Head's backup download. */
(function () {
    const db = window.AlumniCloud;
    const contact = "alumniaffairs@ucn.edu.ph";
    /* A string is a paragraph; an array is a bulleted list. */
    const notice = [
        ["", "This notice explains how the Alumni Affairs Office handles your personal information in this system, in line with Republic Act No. 10173 (Data Privacy Act of 2012)."],
        ["Who collects your data", "The Alumni Affairs Office of the University of Camarines Norte."],
        ["What we collect", [
            "Identity: name, birth date, age and sex",
            "Contact details: email address, contact number and home address",
            "Academic details: student number (if available), college, degree program and year graduated",
            "Proof of graduation, if you attach one",
            "Employment information from your employability report",
            "Office Survey Form: your ratings, comments, transaction duration and the basic information you enter",
            "Account records: your registration status and the changes made to your reports"
        ]],
        ["Why we collect it", [
            "To confirm that you are a graduate before giving you an account",
            "To monitor the employment of graduates per program, college and batch",
            "To prepare institutional reports, including for quality assurance and accreditation",
            "To send you account notices, verification codes and alumni announcements",
            "To improve the services of the office using survey feedback"
        ]],
        ["Who can see it", [
            "You, for your own records",
            "The Alumni Affairs Head",
            "The Coordinator of your college"
        ]],
        ["Sharing", "Your data is not sold. Summary reports show totals and rates. Downloaded lists with names are for the authorized office staff only."],
        ["Where it is stored", "On Supabase cloud servers in Singapore. Verification codes and notices are sent through the office's email service (Google), so your email address and the message pass through it."],
        ["How it is protected", "Access needs a password, and each staff account sees only what its role allows. Keep your password and codes to yourself, and log out on shared computers."],
        ["How long we keep it", "As part of the office's alumni records, for as long as they are needed for the purposes above. You may ask us to delete your data."],
        ["Your rights", [
            "Be informed about how your data is used",
            "Ask for a copy of your data",
            "Ask to correct wrong or outdated data",
            "Object to its use, or ask to delete or block it",
            "File a complaint with the National Privacy Commission"
        ]],
        ["Contact us", `For any concern or request about your data, email the Alumni Affairs Office at ${contact}.`]
    ];

    function body() {
        const escape = AlumniHtml.escape;
        return notice.map(([title, content]) => (title ? `<h4>${title}</h4>` : "") + (Array.isArray(content)
            ? `<ul>${content.map(item => `<li>${escape(item)}</li>`).join("")}</ul>`
            : `<p>${escape(content)}</p>`)).join("");
    }

    function show() {
        const modal = document.createElement("div");
        modal.className = "modal show active";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-label", "Privacy notice");
        modal.innerHTML = `<div class="modal-content privacy"><div class="modal-header"><h2>Privacy Notice</h2>
            <button type="button" class="modal-close" aria-label="Close">&times;</button></div>
            <div class="modal-body">${body()}</div></div>`;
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

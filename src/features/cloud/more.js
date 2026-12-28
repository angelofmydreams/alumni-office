/* Survey, forgot password, return for compliance, history, activity logs, email notice. */
(function () {
    const db = window.AlumniCloud;
    const $ = id => document.getElementById(id);
    const esc = value => AlumniHtml.escape(value);
    const node = html => Object.assign(document.createElement("template"), { innerHTML: html.trim() }).content.firstChild;
    const fail = (title, error) => showNotification(title, error.message || error, "error");

    /* Office survey: anyone may send, only the Head can read. */
    async function sendSurvey(record) {
        const { error } = await db.from("survey_responses").insert({ answers: record });
        if (error) fail("Survey Not Sent Online", error);
    }
    async function loadSurveys() {
        const { data, error } = await db.from("survey_responses").select("*");
        if (!error) localStorage.setItem("alumniOfficeSurveyResponses", JSON.stringify(data.map(r => r.answers)));
    }

    async function notify(id) {
        const { error } = await db.functions.invoke("notify-alumni", { body: { id } });
        if (!error) return;
        const detail = await error.context?.json?.().catch(() => null);
        fail("Email Not Sent", detail?.error || error.message);
    }

    async function responseStatus(record) {
        const { error } = await db.rpc("set_response_status", { target: record.alumniAccountId, new_status: record.responseStatus });
        if (error) fail("Status Not Saved", error);
    }

    /* Employment history */
    async function history(container, alumniId) {
        const parent = container.parentNode;
        parent.querySelectorAll(":scope > .history").forEach(el => el.remove());
        if (!alumniId) return;
        const box = node(`<div class="history"><h4>Submission history</h4></div>`);
        container.after(box);
        const { data, error } = await db.from("employability_history").select("*").eq("alumni_id", alumniId).order("saved_at", { ascending: false });
        if (error || !data.length) return void box.append(node(`<p>${error ? esc(error.message) : "No submissions yet."}</p>`));
        box.append(node(`<div class="table-wrapper"><table><thead><tr><th>Updated</th><th>Status</th><th>Position and company</th></tr></thead><tbody>${
            data.map((h, i) => {
                const a = h.answers;
                return `<tr><td>${esc(new Date(h.saved_at).toLocaleDateString())}${i ? "" : " <b>(current)</b>"}</td>
                    <td>${esc(a.employmentStatus || (/^yes/i.test(a.currentlyEmployed) ? "Employed" : "Not employed"))}</td>
                    <td>${esc([a.jobPosition, a.companyAgency || a.businessName].filter(Boolean).join(", ") || "-")}</td></tr>`;
            }).join("")}</tbody></table></div>`));
    }

    /* Return for compliance */
    function addReturnButton(id) {
        const reply = $("headDocumentReply");
        if (!reply) return;
        reply.parentNode.querySelector(".return-button")?.remove();
        const button = node(`<button type="button" class="btn btn-outline return-button">Return for compliance</button>`);
        button.addEventListener("click", () => {
            const item = documents.find(d => d.id === id);
            if (!reply.value.trim()) return fail("Remarks Required", "Say what is missing or wrong.");
            Object.assign(item, { status: "Returned", headReply: reply.value.trim(), headViewed: true });
            saveData();
            ["show", "active"].forEach(c => $("documentModal").classList.remove(c));
            $("documentModal").classList.add("hidden");
            populateDocumentArchive();
            showNotification("Returned", "The Coordinator will see your remarks.");
        });
        reply.after(button);
    }

    function returnedList(home) {
        home.querySelector(".returned")?.remove();
        const returned = documents.filter(d => d.status === "Returned" && d.deliveryUnit === currentUser.deliveryUnit);
        if (!returned.length) return;
        const box = node(`<details class="new-documents returned" open><summary>${returned.length} returned for compliance</summary></details>`);
        returned.forEach(item => {
            const row = node(`<form class="returned-row"><strong>${esc(item.documentName)}</strong><span>${esc(item.headReply)}</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx" required><button type="submit" class="btn btn-primary btn-sm">Resubmit</button></form>`);
            row.addEventListener("submit", event => {
                event.preventDefault();
                const file = row.querySelector("input").files[0];
                if (file.size > 5 * 1024 * 1024) return fail("File Too Large", "Use a file up to 5 MB.");
                const reader = new FileReader();
                reader.onload = () => {
                    delete item.filePath;
                    Object.assign(item, { fileData: reader.result, fileName: file.name, fileType: file.type,
                        status: "Submitted", headViewed: false, revision: Date.now(), forwardedToHead: true });
                    saveData();
                    returnedList(home);
                    showNotification("Resubmitted", "The corrected file was sent to the Head.");
                };
                reader.readAsDataURL(file);
            });
            box.append(row);
        });
        home.prepend(box);
    }

    async function showLogs() {
        const { data, error } = await db.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(100);
        $("logRows").innerHTML = error || !data.length
            ? `<tr><td colspan="4" class="review-empty">${error ? esc(error.message) : "No activity yet."}</td></tr>`
            : data.map(l => `<tr><td>${esc(new Date(l.created_at).toLocaleString())}</td><td>${esc(l.actor_name)}</td><td>${esc(l.action)}</td><td>${esc(l.details)}</td></tr>`).join("");
    }

    async function staff() {
        if (currentUser.role === "head") await loadSurveys();
        else returnedList($("coordinatorHome"));
    }

    /* Forgot password: Supabase emails a code. */
    function forgot() {
        const modal = node(`<div class="modal show active" role="dialog" aria-modal="true" aria-label="Reset password"><div class="modal-content">
            <div class="modal-header"><h2>Reset your password</h2><button type="button" class="modal-close" aria-label="Close">&times;</button></div>
            <form class="modal-body">
                <div class="form-group"><label>Email<input type="email" name="email" required></label></div>
                <div class="step hidden"><div class="form-group"><label>Code from the email<input name="code" inputmode="numeric" autocomplete="one-time-code"></label></div>
                <div class="form-group"><label>New password (at least 8 characters)<input type="password" name="password" autocomplete="new-password"></label></div></div>
                <p class="message" role="alert"></p>
                <button type="submit" class="btn btn-primary">Send code</button>
            </form></div></div>`);
        const form = modal.querySelector("form"), message = form.querySelector(".message"), button = form.querySelector("[type=submit]");
        let sent = false, verified = false;
        modal.querySelector(".modal-close").addEventListener("click", async () => { if (verified) await db.auth.signOut(); modal.remove(); });
        form.addEventListener("submit", async event => {
            event.preventDefault();
            const email = form.email.value.trim().toLowerCase();
            button.disabled = true;
            try {
                if (!sent) {
                    const { error } = await db.auth.resetPasswordForEmail(email);
                    if (error) throw error;
                    sent = true;
                    form.email.readOnly = true;
                    form.querySelector(".step").classList.remove("hidden");
                    button.textContent = "Change password";
                    message.textContent = "If that email has an account, a code was sent.";
                } else {
                    if (form.password.value.length < 8) throw new Error("Use at least 8 characters.");
                    if (!verified) {
                        const { error } = await db.auth.verifyOtp({ email, token: form.code.value.trim(), type: "recovery" });
                        if (error) throw error;
                        verified = true;
                    }
                    const { error } = await db.auth.updateUser({ password: form.password.value });
                    if (error) throw error;
                    await db.auth.signOut();
                    modal.remove();
                    showNotification("Password Changed", "Sign in with your new password.");
                }
            } catch (error) {
                message.textContent = error.message;
            } finally {
                button.disabled = false;
            }
        });
        document.body.append(modal);
    }

    document.addEventListener("DOMContentLoaded", () => {
        const link = node(`<button type="button" class="link-button">Forgot password?</button>`);
        link.addEventListener("click", forgot);
        $("loginForm").append(link);
        document.querySelector('[data-page="activityLogs"]').addEventListener("click", showLogs);
        const review = window.reviewForwardedDocument;
        window.reviewForwardedDocument = function (id, ...rest) {
            review.call(this, id, ...rest);
            addReturnButton(id);
        };
    });

    window.AlumniMore = Object.freeze({ staff, sendSurvey, notify, responseStatus, history });
})();

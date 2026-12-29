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
<<<<<<< Updated upstream
        const box = node(`<details class="new-documents returned"><summary><span class="new-count">${returned.length}</span><span><strong>Returned for compliance</strong><small>Fix and resubmit</small></span></summary></details>`);
        returned.forEach(item => {
            const row = node(`<form class="returned-row"><strong>${esc(item.documentName)}</strong>
                <dl>${[["Head's remarks", item.headReply], ["Type", item.type], ["Year", item.year], ["Description", item.description],
                    ["File", item.fileName], ["Submitted by", item.submittedBy], ["Date submitted", item.dateSubmitted && formatDate(item.dateSubmitted)]]
                    .filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
                <button type="button" class="btn btn-outline btn-sm view-returned">View document</button>
                <label>Corrected file</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx" required><button type="submit" class="btn btn-primary btn-sm">Resubmit</button></form>`);
=======
        const box = node(`<details class="new-documents returned"><summary><span class="new-count">${returned.length}</span>
            <span><strong>Returned for compliance</strong><small>Open to see the remarks and resubmit</small></span></summary></details>`);
        returned.forEach(item => {
            const details = [["Type", item.type], ["Delivery Unit", item.deliveryUnit], ["Program", item.program], ["Year", item.year],
                ["Description", item.description], ["Submitted by", item.submittedBy],
                ["Date submitted", item.dateSubmitted && formatDate(item.dateSubmitted)], ["Reviewed by", item.reviewedBy], ["File name", item.fileName]]
                .filter(([, value]) => value).map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("");
            const row = node(`<form class="returned-row"><strong>${esc(item.documentName)}</strong>
                <div class="returned-remarks"><b>Remarks from the Head</b><span>${esc(item.headReply)}</span></div>
                <dl class="review-details">${details}</dl>
                ${item.fileUrl ? `<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" download="${esc(item.fileName || item.documentName)}">View the submitted file</a>` : "<small>No file preview available.</small>"}
                <label>Corrected file<input type="file" accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx" required></label>
                <button type="submit" class="btn btn-primary btn-sm">Resubmit</button></form>`);
            const link = row.querySelector("a");
            if (link) link.href = item.fileUrl;
>>>>>>> Stashed changes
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
            row.querySelector(".view-returned").addEventListener("click", () => openDocumentModal(item.id));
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

    /* Forgot password: email, then the code, then the new password. */
    // Keep equal to "Email OTP Expiration" in Supabase (600 seconds). Supabase is what really expires the code.
    const CODE_MINUTES = 10;
    const RESEND_SECONDS = 60;

    function forgot() {
        const modal = node(`<div class="modal show active forgot-modal" role="dialog" aria-modal="true" aria-label="Reset password"><div class="modal-content">
            <button type="button" class="modal-close" aria-label="Close">&times;</button>
            <form class="modal-body" novalidate>
                <ol class="forgot-progress" aria-hidden="true"><li></li><li></li><li></li></ol>
                <div class="forgot-icon" aria-hidden="true"><i class="fa-solid fa-lock"></i></div>
                <h2></h2>
                <p class="forgot-help"></p>
                <section data-step="0"><div class="form-group"><label>Email address<input type="email" name="email" autocomplete="username" placeholder="you@example.com"></label></div></section>
                <section data-step="1" hidden><div class="form-group"><label>Verification code<input name="code" class="forgot-code" inputmode="numeric" autocomplete="one-time-code" maxlength="10"></label></div>
                    <p class="forgot-timer"></p></section>
                <section data-step="2" hidden><div class="form-group"><label>New password<input type="password" name="password" autocomplete="new-password" placeholder="At least 8 characters"></label></div>
                    <div class="form-group"><label>Confirm new password<input type="password" name="confirm" autocomplete="new-password"></label></div>
                    <label class="forgot-show"><input type="checkbox" name="show"> Show password</label></section>
                <p class="message" role="alert"></p>
                <button type="submit" class="btn btn-primary forgot-submit"></button>
                <button type="button" class="link-button forgot-resend" hidden></button>
                <button type="button" class="link-button forgot-back">Back to sign in</button>
            </form></div></div>`);
        const form = modal.querySelector("form"), message = form.querySelector(".message"),
            button = form.querySelector(".forgot-submit"), resend = form.querySelector(".forgot-resend"),
            timer = form.querySelector(".forgot-timer");
        let step = 0, email = "", expiresAt = 0, resendAt = 0, verified = false, clock = null;

        const labels = [
            ["Forgot your password?", "Enter your email and we will send you a verification code.", "Send code"],
            ["Check your email", "", "Verify code"],
            ["Set a new password", "Choose a password you have not used before.", "Save new password"]
        ];
        const expired = () => Date.now() >= expiresAt;

        function show(next) {
            step = next;
            const [title, help, action] = labels[step];
            form.querySelector("h2").textContent = title;
            form.querySelector(".forgot-help").textContent = help || `If ${email} has an account, a code is on its way. Check your spam folder too.`;
            button.textContent = action;
            message.textContent = "";
            form.querySelectorAll("section").forEach(section => { section.hidden = Number(section.dataset.step) !== step; });
            form.querySelectorAll(".forgot-progress li").forEach((dot, i) => dot.classList.toggle("done", i <= step));
            resend.hidden = step !== 1;
            setTimeout(() => form.querySelector(`[data-step="${step}"] input`).focus(), 50);
        }

        function tick() {
            const left = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
            const wait = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
            timer.textContent = left ? `Code expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "Your code has expired. Request a new one.";
            timer.classList.toggle("expired", !left);
            resend.disabled = wait > 0;
            resend.textContent = wait ? `Resend code in ${wait}s` : "Resend code";
        }

        async function sendCode() {
            const { error } = await db.auth.resetPasswordForEmail(email);
            if (error) throw error;
            expiresAt = Date.now() + CODE_MINUTES * 60000;
            resendAt = Date.now() + RESEND_SECONDS * 1000;
            clearInterval(clock);
            clock = setInterval(tick, 1000);
            tick();
        }

        async function close() {
            clearInterval(clock);
            modal.remove();
            if (verified) await db.auth.signOut();
        }

        modal.querySelector(".modal-close").addEventListener("click", close);
        form.querySelector(".forgot-back").addEventListener("click", close);
        modal.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
        form.show.addEventListener("change", () => {
            form.password.type = form.confirm.type = form.show.checked ? "text" : "password";
        });
        resend.addEventListener("click", async () => {
            resend.disabled = true;
            try {
                await sendCode();
                form.code.value = "";
                message.textContent = "A new code was sent.";
            } catch (error) {
                message.textContent = error.message;
                resend.disabled = false;
            }
        });
        form.addEventListener("submit", async event => {
            event.preventDefault();
            message.textContent = "";
            button.disabled = true;
            button.classList.add("loading");
            try {
                if (step === 0) {
                    email = form.email.value.trim().toLowerCase();
                    if (!email || !form.email.checkValidity()) throw new Error("Enter a valid email address.");
                    await sendCode();
                    show(1);
                } else if (step === 1) {
                    const token = form.code.value.trim();
                    if (!token) throw new Error("Enter the code from the email.");
                    if (expired()) throw new Error("Your code has expired. Request a new one.");
                    const { error } = await db.auth.verifyOtp({ email, token, type: "recovery" });
                    if (error) throw error;
                    verified = true;
                    clearInterval(clock);
                    show(2);
                } else {
                    if (form.password.value.length < 8) throw new Error("Use at least 8 characters.");
                    if (form.password.value !== form.confirm.value) throw new Error("The passwords do not match.");
                    const { error } = await db.auth.updateUser({ password: form.password.value });
                    if (error) throw error;
                    await close();
                    showNotification("Password Changed", "Sign in with your new password.");
                }
            } catch (error) {
                message.textContent = error.message;
            } finally {
                button.disabled = false;
                button.classList.remove("loading");
            }
        });
        document.body.append(modal);
        show(0);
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

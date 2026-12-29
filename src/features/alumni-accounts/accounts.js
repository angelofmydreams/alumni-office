/* Alumni user accounts: registration, sign in, status page, and staff review.
   Stored apart from staff accounts because loadData() rebuilds that list. */
(function () {
    const STORE_KEY = "alumniUserAccounts";
    const SESSION_KEY = "alumniPortalSession";
    const MAX_PROOF_BYTES = 1024 * 1024;
    const LABELS = { pending: "Pending review", approved: "Approved", rejected: "Not approved" };

    const $ = id => document.getElementById(id);
    const val = id => ($(id)?.value || "").trim();
    const esc = value => AlumniHtml.escape(value);
    const normalizeEmail = value => String(value || "").trim().toLowerCase();

    const db = window.AlumniCloud;
    let cache = [];
    const readAll = () => cache;
    const must = result => { if (result.error) throw result.error; return result.data; };
    const columns = { firstName: "first_name", middleName: "middle_name", lastName: "last_name", suffix: "suffix",
        birthDate: "birth_date", sex: "sex", contact: "contact", address: "address", studentNumber: "student_number",
        deliveryUnit: "delivery_unit", program: "program", graduationYear: "graduation_year", email: "email" };

    function fromRow(row) {
        const a = { id: row.user_id, status: row.status, remarks: row.remarks || "", previousRemarks: row.previous_remarks || "",
            dateSubmitted: row.created_at,
            proof: row.proof_path ? { path: row.proof_path, name: row.proof_path.split("/").pop() } : null };
        Object.entries(columns).forEach(([key, column]) => { a[key] = row[column] ?? ""; });
        return a;
    }

    async function refresh() {
        cache = must(await db.from("alumni").select("*")).map(fromRow);
    }

    const change = async (id, values) => must(await db.from("alumni").update(values).eq("user_id", id).select().single());

    function showOnly(id) {
        ["loginPage", "alumniRegistrationPage", "alumniPendingPage", "alumniAccountPage"]
            .forEach(page => $(page)?.classList.toggle("hidden", page !== id));
        window.scrollTo(0, 0);
    }

    function fullName(a) {
        return [a.firstName, a.middleName, a.lastName, a.suffix].filter(Boolean).join(" ");
    }

    /* ---------- Registration ---------- */

    const selectedText = id => val(id) ? $(id).selectedOptions[0].textContent : "";

    function formError(message, fieldId) {
        const box = $("registrationError");
        box.textContent = message;
        box.classList.toggle("hidden", !message);
        if (fieldId) $(fieldId)?.focus();
    }

    function readAddress() {
        if ($("regCountry").value === "PHILIPPINES") {
            for (const [id, label] of [["regProvince", "province"], ["regMunicipality", "city or municipality"], ["regBarangay", "barangay"]]) {
                if (!val(id)) return { error: `Select your ${label}.`, field: id };
            }
            return { address: [val("regHouseNumber"), val("regStreet"), selectedText("regBarangay"),
                selectedText("regMunicipality"), selectedText("regProvince"), val("regZipCode"), "PHILIPPINES"]
                .filter(Boolean).join(", ") };
        }
        if (!val("regInternationalCountry")) return { error: "Select your country.", field: "regInternationalCountry" };
        return { address: [val("regInternationalStreet"), val("regInternationalCity"), val("regInternationalProvince"),
            val("regInternationalPostalCode"), val("regInternationalCountry")].filter(Boolean).join(", ") };
    }

    /* Step 2 of sign up: the code sent by email. */
    const CODE_SECONDS = 30; // keep equal to "Email OTP Expiration" and the resend interval in Supabase
    let codeTimer = 0;

    function codeError(message) {
        const box = $("codeError");
        if (!box) return formError(message);
        box.textContent = message;
        box.classList.remove("hidden");
    }

    function startCountdown() {
        clearInterval(codeTimer);
        const ends = Date.now() + CODE_SECONDS * 1000;
        const tick = () => {
            if (!$("codeTimer")) return clearInterval(codeTimer);
            const left = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
            $("codeTimer").textContent = left ? `The code expires in ${left} second${left > 1 ? "s" : ""}.` : "The code has expired. Send a new one.";
            $("codeTimer").className = `code-timer${left > 10 ? "" : left ? " ending" : " expired"}`;
            if (!left) showNotification("Code Expired", "Click Send a new code, then enter it right away.", "error");
            $("verifyCode").disabled = !left;
            $("resendCode").classList.toggle("hidden", Boolean(left));
            if (!left) clearInterval(codeTimer);
        };
        tick();
        codeTimer = setInterval(tick, 250);
    }

    function closeCodeStep() {
        clearInterval(codeTimer);
        $("codeStep")?.remove();
        $("alumniRegistrationForm").classList.remove("hidden");
    }

    function showCodeStep(email) {
        const form = $("alumniRegistrationForm");
        closeCodeStep();
        form.classList.add("hidden");
        form.insertAdjacentHTML("afterend", `<form id="codeStep" class="code-step" novalidate>
            <p class="code-steps"><span>1. Your details</span><strong>2. Verify email</strong></p>
            <h3>Enter your one-time code</h3>
            <p>We sent it to <b></b>.</p>
            <input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" aria-label="One-time code" required>
            <p id="codeTimer" role="status"></p>
            <p id="codeError" class="form-error hidden" role="alert"></p>
            <button type="submit" id="verifyCode" class="btn btn-primary">Verify and submit</button>
            <button type="button" id="resendCode" class="btn btn-outline hidden">Send a new code</button>
            <button type="button" id="backToDetails" class="btn btn-outline">Back</button></form>`);
        const step = $("codeStep");
        step.querySelector("b").textContent = email;
        step.addEventListener("submit", event => {
            event.preventDefault();
            const code = step.elements.code.value.trim();
            if (!code) return codeError("Enter the code.");
            if ($("verifyCode").disabled || form.dataset.busy) return;
            $("codeError").classList.add("hidden");
            form.dataset.code = code;
            form.requestSubmit();
        });
        $("resendCode").addEventListener("click", async () => {
            const { error } = await db.auth.resend({ type: "signup", email });
            if (error) return codeError(error.message);
            $("codeError").classList.add("hidden");
            step.elements.code.value = "";
            startCountdown();
        });
        $("backToDetails").addEventListener("click", closeCodeStep);
        startCountdown();
        step.elements.code.focus();
        step.scrollIntoView({ block: "center" });
    }

    async function register(event) {
        event.preventDefault();
        const form = event.currentTarget;
        if (form.dataset.busy) return;
        formError("");
        if (!form.reportValidity()) return;

        if (!val("regFirstName")) return formError("Enter your first name.", "regFirstName");
        if (!val("regLastName")) return formError("Enter your last name.", "regLastName");
        const password = $("regPassword").value;
        if (!editing && password !== $("regConfirmPassword").value) return formError("The two passwords do not match.", "regConfirmPassword");

        const keepAddress = editing && !val("regProvince") && !val("regInternationalCountry");
        const { address, error, field } = keepAddress ? { address: editing.address } : readAddress();
        if (error) return formError(error, field);

        const email = normalizeEmail(val("regEmail"));
        const file = $("regProof").files[0];
        const born = $("regBirthDate").valueAsDate, years = born ? (Date.now() - born) / 31557600000 : 0;
        if (years < 15 || years > 100) return formError("Check your date of birth.", "regBirthDate");
        if (file && file.size > MAX_PROOF_BYTES) return formError("Proof of graduation must be 1 MB or smaller.", "regProof");

        form.dataset.busy = "1";
        try {
            let userId = editing?.id;
            if (!editing) {
                const code = form.dataset.code;
                delete form.dataset.code;
                let result = code ? await db.auth.verifyOtp({ email, token: code, type: "signup" })
                    : await db.auth.signUp({ email, password });
                if (!code && (result.error || !result.data.session)) {
                    const signedIn = await db.auth.signInWithPassword({ email, password });
                    if (!signedIn.error) result = signedIn;
                }
                if (result.error) {
                    if (code) return codeError(result.error.message);
                    return formError(result.error.message, "regEmail");
                }
                if (!result.data.session) {
                    if (result.data.user?.identities?.length === 0) return formError("This email already has an account. Sign in instead.", "regEmail");
                    return showCodeStep(email);
                }
                closeCodeStep();
                userId = result.data.user.id;
                if (must(await db.from("alumni").select("user_id").eq("user_id", userId)).length) {
                    await db.auth.signOut();
                    return formError("This email already has an account. Sign in to check its status.", "regEmail");
                }
            }
            const account = { firstName: val("regFirstName"), middleName: val("regMiddleName"), lastName: val("regLastName"),
                suffix: val("regSuffix"), birthDate: val("regBirthDate"), sex: val("regSex"), contact: val("regContact"),
                address, studentNumber: val("regStudentNumber"), deliveryUnit: val("regDeliveryUnit"),
                program: val("regProgram"), graduationYear: val("regGraduationYear"), email };
            const row = Object.fromEntries(Object.entries(columns).map(([key, column]) => [column, account[key]]));
            if (file) {
                row.proof_path = `${userId}/${Date.now()}.${file.name.split(".").pop().toLowerCase()}`;
                must(await db.storage.from("proofs").upload(row.proof_path, file));
            }
            if (editing) {
                const saved = fromRow(await change(userId, { ...row, status: "pending" }));
                stopEditing();
                await refresh();
                showAccount(saved);
                return showNotification("Request Resubmitted", "Your registration is waiting for review again.");
            }
            must(await db.from("alumni").insert({ ...row, user_id: userId }));
            await db.auth.signOut();
            $("credentialEmail").textContent = email;
            $("credentialPassword").textContent = password;
            $("credentialsModal").classList.add("show", "active");
            form.reset();
            ["regProgram", "regMunicipality", "regBarangay"].forEach(id => { $(id).disabled = true; });
            $("regCountry").dispatchEvent(new Event("change"));
            $("pendingAlumniName").textContent = fullName(account);
            $("pendingDeliveryUnit").textContent = account.deliveryUnit;
            showOnly("alumniPendingPage");
        } catch (err) {
            console.error("Registration failed:", err);
            formError(`Your registration was not saved. ${err.message || "Check your connection and try again."}`);
        } finally {
            delete form.dataset.busy;
        }
    }

    /* ---------- Fix and resubmit a rejected request ---------- */

    let editing = null;
    const passwordFields = ["regPassword", "regConfirmPassword"];

    function setEditMode(on) {
        passwordFields.forEach(id => {
            $(id).required = !on;
            $(id).closest(".form-group").classList.toggle("hidden", on);
        });
        $("regEmail").readOnly = on;
        $("resubmitNote").classList.toggle("hidden", !on);
        closeCodeStep();
        document.querySelector("#alumniRegistrationForm [type=submit]").textContent = on ? "Resubmit request" : "Next: verify email";
    }

    function stopEditing() {
        if (!editing) return;
        editing = null;
        $("alumniRegistrationForm").reset();
        setEditMode(false);
    }

    function startResubmit() {
        const a = readAll().find(item => item.id === signedInId);
        if (a?.status !== "rejected") return;
        editing = a;
        formError("");
        setEditMode(true);
        const fields = { regFirstName: a.firstName, regMiddleName: a.middleName, regLastName: a.lastName,
            regSuffix: a.suffix, regBirthDate: a.birthDate, regSex: a.sex, regContact: a.contact,
            regStudentNumber: a.studentNumber, regDeliveryUnit: a.deliveryUnit, regProgram: a.program,
            regGraduationYear: a.graduationYear, regEmail: a.email };
        Object.entries(fields).forEach(([id, value]) => {
            $(id).value = value;
            $(id).dispatchEvent(new Event("change"));
        });
        $("resubmitNote").textContent = `Reviewer remarks: ${a.remarks} | Current address: ${a.address}. Leave the address dropdowns blank to keep it.`
            + (a.proof ? ` Attached proof: ${a.proof.name}.` : "");
        showOnly("alumniRegistrationPage");
    }

    /* ---------- Sign in for staff and alumni ---------- */

    let signedInId = null;

    async function enter(user) {
        signedInId = user.id;
        const staff = must(await db.from("profiles").select("*").eq("id", user.id))[0];
        await refresh();
        await AlumniSync.load();
        if (staff) {
            currentUser = { id: user.id, username: user.email, name: staff.full_name, role: staff.role, deliveryUnit: staff.delivery_unit || "" };
            syncApplicationState();
            showApplication();
            configureUserInterface();
            updateCounts();
            await AlumniMore.staff();
            AlumniReport.staff();
            AlumniUpdates.staff();
            showNotification("Welcome", `Signed in as ${staff.full_name}.`, "success");
            return true;
        }
        const account = readAll().find(a => a.id === user.id);
        if (account) showAccount(account);
        return Boolean(account);
    }

    async function login(username, password) {
        const { data, error } = await db.auth.signInWithPassword({ email: normalizeEmail(username), password });
        if (error) return false;
        const ok = await enter(data.user);
        if (ok) $("loginForm").reset(); else await db.auth.signOut();
        return ok;
    }

    async function changePassword() {
        const current = $("accountCurrentPassword").value, next = $("accountNewPassword").value;
        const fail = message => showNotification("Not Changed", message, "error");
        if (!current) return fail("Enter your current password.");
        if (next.length < 8) return fail("The new password needs at least 8 characters.");
        if (next !== $("accountConfirmPassword").value) return fail("The new passwords do not match.");
        const check = await db.auth.signInWithPassword({ email: currentUser.username, password: current });
        if (check.error) return fail("The current password is incorrect.");
        const { error } = await db.auth.updateUser({ password: next });
        if (error) return fail(error.message);
        $("accountSettingsForm").reset();
        showNotification("Password Changed", "Use the new password the next time you sign in.");
    }

    async function signOut() {
        signedInId = null;
        cache = [];
        AlumniSync.clear();
        await db.auth.signOut();
    }

    function showAccount(a) {
        const messages = {
            pending: ["Waiting for review", "The Alumni Coordinator of your Delivery Unit, or the Alumni Affairs Office, will check your registration."],
            approved: ["Your account is verified", "Your alumni registration has been approved."],
            rejected: ["Your registration was not approved", "Read the remarks below, fix what was asked, then resubmit."]
        };
        $("accountStatusCard").dataset.status = a.status;
        $("accountStatusTitle").textContent = messages[a.status][0];
        $("accountStatusText").textContent = messages[a.status][1];
        $("accountStatusBadge").textContent = LABELS[a.status];
        $("accountAlumniName").textContent = fullName(a);
        $("accountAlumniEmail").textContent = a.email;
        $("accountAlumniUnit").textContent = a.deliveryUnit;
        $("accountAlumniProgram").textContent = `${a.program}, ${a.graduationYear}`;
        $("accountRemarks").textContent = a.remarks;
        $("remarksCard").classList.toggle("hidden", !a.remarks);
        AlumniMore.history($("reportStatus"), a.status === "approved" ? a.id : null);
        $("resubmitRegistration").classList.toggle("hidden", a.status !== "rejected");
        const approved = a.status === "approved";
        $("alumniAccountPage").dataset.status = a.status;
        $("portalInitials").textContent = `${a.firstName[0] || ""}${a.lastName[0] || ""}`.toUpperCase();
        currentAlumni = approved ? a : null;
        $("alumniMemberArea").classList.toggle("hidden", !approved);
        if (approved) {
            const done = alumniEmployabilityRecords.find(r => r.alumniAccountId === a.id);
            $("reportStatus").textContent = done
                ? `Last submitted ${formatDate(done.dateSubmitted)}. Update it when your job details change.`
                : "Not yet submitted.";
            $("openAlumniReport").textContent = done ? "Update report" : "Fill out report";
            $("accountAddress").textContent = a.address;
            $("addressEditor").classList.add("hidden");
        } else {
            returnAddressFields();
        }
        if (approved) AlumniUpdates.alumni(a);
        showOnly("alumniAccountPage");
    }

    /* ---------- Approved alumni: address and employability report ---------- */

    let currentAlumni = null;
    const addressBlocks = () => [$("regCountry").closest(".form-group"),
        $("regPhilippineAddressFields"), $("regInternationalAddressFields")];
    let addressHome = null;

    // The registration address dropdowns are reused here, so they are moved, not copied.
    function editAddress() {
        const blocks = addressBlocks();
        addressHome ||= { parent: blocks[0].parentNode, next: blocks[2].nextSibling };
        $("addressSlot").append(...blocks);
        $("addressEditor").classList.remove("hidden");
    }

    function returnAddressFields() {
        if (!addressHome) return;
        addressBlocks().forEach(el => addressHome.parent.insertBefore(el, addressHome.next));
    }

    async function saveAddress(event) {
        event.preventDefault();
        const { address, error, field } = readAddress();
        const box = $("addressError");
        box.textContent = error || "";
        box.classList.toggle("hidden", !error);
        if (error) return $(field)?.focus();
        const all = readAll();
        const account = all.find(a => a.id === currentAlumni?.id && a.status === "approved");
        if (!account) return;
        try {
            await change(account.id, { address });
        } catch (err) {
            return showNotification("Not Saved", err.message, "error");
        }
        account.address = address;
        returnAddressFields();
        showAccount(account);
        showNotification("Address Saved", "Your address has been updated.");
    }

    // Set a report field from the account and lock it when the value was accepted.
    function prefill(id, value) {
        const el = $(id);
        if (!el) return;
        const option = el.tagName === "SELECT" &&
            [...el.options].find(o => o.value.toLowerCase() === String(value).toLowerCase());
        el.value = option ? option.value : value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        if (el.tagName === "SELECT") el.disabled = Boolean(el.value);
        else el.readOnly = Boolean(el.value);
    }

    function openReport() {
        const a = currentAlumni;
        if (!a) return;
        returnAddressFields();
        showOnly(null);
        showPublicAlumniFormPage();
        [["alumniFirstName", a.firstName], ["alumniMiddleName", a.middleName], ["alumniLastName", a.lastName],
         ["alumniSuffix", a.suffix], ["alumniSex", a.sex], ["alumniDateOfBirth", a.birthDate],
         ["alumniPublicDeliveryUnit", a.deliveryUnit],
         ["alumniProgram", a.program], ["alumniBatchYear", a.graduationYear]]
            .forEach(([id, value]) => prefill(id, value));
        prefill("alumniAge", ageFrom(a.birthDate));
        const saved = alumniEmployabilityRecords.find(r => r.alumniAccountId === a.id)?.formValues;
        restoreAnswers(saved);
        setTimeout(() => restoreAddress(saved), 1200); // after the address lists finish loading
        showUpdateLayout(a);
    }

    function restoreAddress(saved) {
        Object.entries(saved?.__address || {}).forEach(([id, [value, text]]) => {
            const el = $(id);
            if (!el || !value) return;
            if (el.tagName === "SELECT" && ![...el.options].some(o => o.value === value)) el.add(new Option(text, value));
            el.disabled = false;
            el.value = value;
        });
    }

    function showUpdateLayout(a) {
        const contact = $("alumniContactNumber");
        if (!contact.value) contact.value = a.contact;
        const hidden = ["alumniLastName", "alumniFirstName", "alumniMiddleName", "alumniSuffix", "alumniSex", "alumniDateOfBirth",
            "alumniAge", "alumniPublicDeliveryUnit", "alumniProgram", "alumniBatchYear"];
        const badBirthDate = !validAge(ageFrom(a.birthDate));
        const optional = ["alumniMiddleName", "alumniSuffix"];
        hidden.forEach(id => {
            const el = $(id);
            // Anything missing or wrong stays on screen so it can be fixed.
            const fix = (!el.value && !optional.includes(id)) || (badBirthDate && ["alumniDateOfBirth", "alumniAge"].includes(id));
            if (fix) { el.disabled = false; el.readOnly = id === "alumniAge"; }
            el.closest(".form-group")?.classList.toggle("hidden", !fix);
        });
        $("profileSummary")?.remove();
        const summary = document.createElement("div");
        summary.id = "profileSummary";
        summary.textContent = `${fullName(a)} | ${a.program} | ${a.deliveryUnit} | Class of ${a.graduationYear}`;
        $("alumniPublicForm").prepend(summary);
    }

    const ageFrom = date => {
        const born = new Date(`${date}T00:00:00`), today = new Date();
        const hadBirthday = today >= new Date(today.getFullYear(), born.getMonth(), born.getDate());
        return today.getFullYear() - born.getFullYear() - (hadBirthday ? 0 : 1);
    };
    const validAge = age => age >= 15 && age <= 100;

    function leaveReport() {
        closePublicAlumniFormPage();
        if (currentAlumni) showAccount(currentAlumni);
    }

    // Address dropdowns load from the internet, so they are chosen again on each update.
    const addressField = /Country|Province|Municipality|Barangay|City|ZipCode|Purok|HouseNumber|Postal|Address/;
    const answerFields = () => [...$("alumniPublicForm").elements]
        .filter(el => el.id && !["button", "submit", "reset"].includes(el.type) && !addressField.test(el.id));

    function restoreAnswers(saved) {
        if (!saved) return;
        answerFields().forEach(el => {
            if (el.disabled && el.tagName === "SELECT" && el.value) return;
            if (el.readOnly || !(el.id in saved)) return;
            if (el.type === "checkbox") el.checked = saved[el.id];
            else el.value = saved[el.id];
            el.dispatchEvent(new Event("change", { bubbles: true }));
        });
    }

    // The old record steps aside so the duplicate check passes, and returns if saving fails.
    let previousRecord = null, answers = null, recordsBefore = 0;
    function initializeReport() {
        const form = $("alumniPublicForm");
        form.addEventListener("submit", () => {
            answers = Object.fromEntries(answerFields().map(el => [el.id, el.type === "checkbox" ? el.checked : el.value]));
            answers.__address = Object.fromEntries([...$("alumniPublicForm").elements].filter(el => el.id && addressField.test(el.id))
                .map(el => [el.id, [el.value, el.tagName === "SELECT" ? el.selectedOptions[0]?.textContent : el.value]]));
            const index = currentAlumni ? alumniEmployabilityRecords.findIndex(r => r.alumniAccountId === currentAlumni.id) : -1;
            previousRecord = index < 0 ? null : alumniEmployabilityRecords.splice(index, 1)[0];
            recordsBefore = alumniEmployabilityRecords.length;
        }, true);
        form.addEventListener("submit", async () => {
            if (!currentAlumni || alumniEmployabilityRecords.length <= recordsBefore) {
                if (previousRecord) alumniEmployabilityRecords.push(previousRecord);
                previousRecord = null;
                return;
            }
            const record = alumniEmployabilityRecords.at(-1);
            Object.assign(record, { alumniAccountId: currentAlumni.id, formValues: answers });
            if (previousRecord) Object.assign(record, { id: previousRecord.id, createdAt: previousRecord.createdAt });
            previousRecord = null;
            saveData();
            if (!await AlumniSync.saveReport(record, currentAlumni)) return;
            const born = record.dateOfBirth;
            if (born && born !== currentAlumni.birthDate && !validAge(ageFrom(currentAlumni.birthDate))) {
                try { await change(currentAlumni.id, { birth_date: born }); currentAlumni.birthDate = born; }
                catch (error) { showNotification("Birth Date Not Saved", error.message, "error"); }
            }
            if (record.presentAddress) {
                try { await change(currentAlumni.id, { address: record.presentAddress }); currentAlumni.address = record.presentAddress; }
                catch (error) { showNotification("Address Not Saved", error.message, "error"); }
            }
            leaveReport();
        });
        $("openAlumniReport").addEventListener("click", openReport);
        $("alumniDateOfBirth").addEventListener("change", () => {
            const age = ageFrom($("alumniDateOfBirth").value);
            $("alumniAge").value = Number.isFinite(age) ? age : "";
        });
        document.querySelector('#publicAlumniFormPage [id^="back"]')?.addEventListener("click", leaveReport);
        $("editAddress").addEventListener("click", editAddress);
        $("alumniAddressForm").addEventListener("submit", saveAddress);
    }

    async function restore() {
        try {
            const { data } = await db.auth.getSession();
            if (data.session) await enter(data.session.user);
        } finally {
            document.dispatchEvent(new Event("alumni:restored"));
        }
    }

    /* ---------- Staff review (Head and Coordinator) ---------- */

    function visibleToUser() {
        if (!currentUser) return [];
        const all = readAll();
        if (currentUser.role === "head") return all;
        if (currentUser.role === "coordinator") return all.filter(a => a.deliveryUnit === currentUser.deliveryUnit);
        return [];
    }

    function updateCounts() {
        const count = visibleToUser().filter(a => a.status === "pending").length;
        document.querySelectorAll(".review-count").forEach(el => {
            el.textContent = count;
            el.classList.toggle("hidden", !count);
        });
        $("sidebarToggle")?.classList.toggle("has-pending", count > 0);
    }

    async function openList() {
        renderList();
        try { await refresh(); renderList(); } catch (err) { showNotification("Not Loaded", err.message, "error"); }
    }

    function renderList() {
        const status = $("reviewStatusFilter").value;
        const search = val("reviewSearch").toLowerCase();
        const rows = visibleToUser()
            .filter(a => !status || a.status === status)
            .filter(a => `${fullName(a)} ${a.email} ${a.studentNumber} ${a.program}`.toLowerCase().includes(search))
            .sort(compareSubmissionDates);

        $("reviewTable").innerHTML = rows.length ? rows.map(a => `
            <tr>
                <td><strong>${esc(fullName(a))}</strong><small>${esc(a.email)}</small></td>
                <td>${esc(a.program)}<small>${esc(a.deliveryUnit)}</small></td>
                <td>${esc(a.graduationYear)}</td>
                <td>${esc(formatDate(a.dateSubmitted))}</td>
                <td><span class="status-pill" data-status="${esc(a.status)}">${esc(LABELS[a.status])}</span></td>
                <td><button type="button" class="btn btn-outline btn-sm" data-review-id="${esc(a.id)}">
                    ${a.status === "pending" ? "Review" : "View"}</button></td>
            </tr>`).join("")
            : `<tr><td colspan="6" class="review-empty">No registrations match. New ones appear here after alumni submit them.</td></tr>`;
        updateCounts();
    }

    let openId = null;

    function openReview(id) {
        const a = visibleToUser().find(item => item.id === id);
        if (!a) return;
        openId = id;
        const details = [
            ["Full name", fullName(a)], ["Date of birth", formatDateOnly(a.birthDate)], ["Sex", a.sex],
            ["Contact number", a.contact], ["Email", a.email], ["Present address", a.address],
            ["Student number", a.studentNumber || "Not provided"], ["Delivery Unit", a.deliveryUnit],
            ["Program", a.program], ["Year graduated", a.graduationYear], ["Status", LABELS[a.status]]
        ];
        if (a.previousRemarks) details.push(["Resubmitted after", a.previousRemarks]);
        if (a.reviewedBy) details.push(["Reviewed by", `${a.reviewedBy}, ${formatDate(a.reviewedAt)}`]);
        $("reviewDetails").innerHTML = details
            .map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")
            + `<div><dt>Proof of graduation</dt><dd>${a.proof
                ? `<button type="button" id="viewProof" class="btn btn-outline">View document</button>`
                : "Not attached"}</dd></div>`;
        $("proofPreview").replaceChildren();
        if (a.proof) $("viewProof").addEventListener("click", () => viewProof(a));
        AlumniMore.history($("proofPreview"), a.status === "approved" ? a.id : null);
        $("reviewRemarks").value = a.remarks;
        $("reviewRemarks").readOnly = a.status !== "pending";
        $("reviewActions").classList.toggle("hidden", a.status !== "pending");
        $("reviewModal").classList.add("show", "active");
    }

    async function viewProof(a) {
        const box = $("proofPreview");
        box.textContent = "Opening...";
        const { data, error } = await db.storage.from("proofs").createSignedUrl(a.proof.path, 300);
        if (openId !== a.id) return;
        if (error) return void (box.textContent = "The file could not be opened. Try again.");
        const isPdf = a.proof.path.toLowerCase().endsWith(".pdf");
        const view = document.createElement(isPdf ? "iframe" : "img");
        view.src = data.signedUrl;
        view[isPdf ? "title" : "alt"] = "Proof of graduation";
        const link = Object.assign(document.createElement("a"), { href: data.signedUrl, target: "_blank", rel: "noopener", textContent: "Open in new tab" });
        box.replaceChildren(view, link);
    }

    function closeReview() {
        $("reviewModal").classList.remove("show", "active");
        openId = null;
    }

    async function decide(status) {
        const all = readAll();
        const account = all.find(a => a.id === openId);
        const allowed = visibleToUser().some(a => a.id === openId);
        if (!account || !allowed || account.status !== "pending") {
            closeReview();
            renderList();
            return showNotification("Not Updated", "This registration was already reviewed or is no longer available.", "error");
        }
        const remarks = val("reviewRemarks");
        if (status === "rejected" && !remarks) {
            $("reviewRemarks").focus();
            return showNotification("Remarks Required", "Tell the alumnus why the registration is not approved.", "error");
        }
        try {
            await change(account.id, { status, remarks, reviewed_by: currentUser.id, reviewed_at: new Date().toISOString() });
        } catch (err) {
            return showNotification("Not Updated", err.message, "error");
        }
        Object.assign(account, { status, remarks });
        AlumniMore.notify(account.id);
        closeReview();
        renderList();
        showNotification(status === "approved" ? "Account Approved" : "Registration Rejected", `${fullName(account)} has been updated.`);
    }

    /* ---------- Outside the Philippines ---------- */

    function initializeInternationalAddress() {
        const api = window.AlumniAddressApis?.international;
        const scope = $("regCountry"), country = $("regInternationalCountry"),
            state = $("regInternationalProvince"), city = $("regInternationalCity");
        let countries = null;

        const fill = (select, label, items) => {
            select.replaceChildren(new Option(label, ""), ...items.map(name => new Option(name, name)));
            select.disabled = !items.length;
        };

        scope.addEventListener("change", async () => {
            const abroad = scope.value !== "PHILIPPINES";
            $("regPhilippineAddressFields").classList.toggle("hidden", abroad);
            $("regInternationalAddressFields").classList.toggle("hidden", !abroad);
            if (!abroad || countries) return;
            try {
                countries = await api.fetchCountriesWithStates();
                fill(country, "Select Country", countries.map(c => c.name).filter(n => n !== "Philippines").sort());
            } catch (error) {
                console.error("Country list failed:", error);
                formError("The country list did not load. Check your connection, then select the location again.");
            }
        });

        async function loadCities(url, body) {
            fill(city, "Loading...", []);
            try {
                const cities = await api.fetchCities(url, body);
                // Ignore replies for a country or state that is no longer selected.
                if (country.value === body.country && (!body.state || state.value === body.state)) {
                    fill(city, "Select City", cities);
                }
            } catch (error) {
                console.error("City list failed:", error);
                fill(city, "City list unavailable", []);
            }
        }

        country.addEventListener("change", () => {
            const match = countries?.find(c => c.name === country.value);
            const states = (match?.states || []).map(s => s.name);
            fill(state, "Select State / Province / Region", states);
            fill(city, "Select City", []);
            if (match && !states.length) loadCities(`${api.baseUrl}/cities`, { country: country.value });
        });

        state.addEventListener("change", () => {
            fill(city, "Select City", []);
            if (state.value) loadCities(`${api.baseUrl}/state/cities`, { country: country.value, state: state.value });
        });
    }

    /* ---------- Start ---------- */

    // Loaded after script.js, so staff data and session are ready here.
    document.addEventListener("DOMContentLoaded", () => {
        $("alumniRegistrationForm").addEventListener("submit", register);
        $("alumniAccountLogout").addEventListener("click", () => {
            signOut();
            currentAlumni = null;
            returnAddressFields();
            showOnly("loginPage");
        });
        $("reviewSearch").addEventListener("input", renderList);
        $("reviewStatusFilter").addEventListener("change", renderList);
        $("reviewTable").addEventListener("click", event => {
            const button = event.target.closest("[data-review-id]");
            if (button) openReview(button.dataset.reviewId);
        });
        $("closeReviewModal").addEventListener("click", closeReview);
        $("approveRegistration").addEventListener("click", () => decide("approved"));
        $("rejectRegistration").addEventListener("click", () => decide("rejected"));
        initializeInternationalAddress();
        initializeReport();
        // Staff sign in with their email, so there is no username to edit.
        $("accountUsername").required = false;
        $("accountUsername").closest(".form-section").classList.add("hidden");
        $("resubmitRegistration").addEventListener("click", startResubmit);
        $("backToLoginFromRegistration").addEventListener("click", () => {
            if (!editing) return;
            stopEditing();
            restore();
        });
        $("logoutBtn").addEventListener("click", signOut);
        $("closeCredentials").addEventListener("click", () => {
            $("credentialPassword").textContent = "";
            $("credentialsModal").classList.remove("show", "active");
        });
        updateCounts();
        restore();
    });

    window.AlumniAccounts = Object.freeze({
        login,
        changePassword,
        renderList: openList,
        updateCounts,
        clearSession: () => {}
    });
})();

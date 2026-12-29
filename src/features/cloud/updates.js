/* Subject and description on forwarded documents, new-document notice, announcements. */
(function () {
    const db = window.AlumniCloud;
    const $ = id => document.getElementById(id);
    const esc = value => AlumniHtml.escape(value);
    const node = html => Object.assign(document.createElement("template"), { innerHTML: html.trim() }).content.firstChild;

    /* ---------- New documents ---------- */
    const seenKey = () => `seenDocuments:${currentUser.id}`;
    const seen = () => AlumniStorage.read(seenKey(), []);
    const incoming = () => documents.filter(d => currentUser.role === "head"
        ? d.forwardedToHead : d.sentByHead && [currentUser.deliveryUnit, "All Delivery Units"].includes(d.deliveryUnit));

    function notice(home) {
        home.querySelector(".new-documents:not(.returned)")?.remove();
        const fresh = incoming().filter(d => !seen().includes(d.id + (d.revision || "")) && d.status !== "Returned");
        if (!fresh.length) return;
        const box = node(`<details class="new-documents"><summary><span class="new-count">${fresh.length}</span>
<<<<<<< Updated upstream
            <span><strong>New document${fresh.length > 1 ? "s" : ""}</strong><small>Waiting for your review</small></span></summary>
=======
            <span><strong>New document${fresh.length > 1 ? "s" : ""}</strong><small>Click to view</small></span></summary>
>>>>>>> Stashed changes
            ${fresh.map(d => `<button type="button" class="update-row" data-doc="${esc(d.id)}">
                <i class="fa-solid fa-file-lines" aria-hidden="true"></i>
                <span><strong>${esc(d.documentName)}</strong><small>${esc(d.submittedBy)}, ${esc(formatDate(d.dateSubmitted))}</small></span>
                <em>Open</em></button>`).join("")}</details>`);
        box.addEventListener("click", event => {
            const id = event.target.closest("[data-doc]")?.dataset.doc;
            if (!id) return;
            AlumniStorage.write(seenKey(), [...seen(), id + (documents.find(d => d.id === id)?.revision || "")]);
            openDocumentModal(id);
            notice(home);
            const again = home.querySelector(".new-documents:not(.returned)");
            if (again) again.open = true;
        });
        home.prepend(box);
    }

    /* ---------- Announcements ---------- */
    const allowed = ["pdf", "jpg", "jpeg", "png", "docx", "xlsx"];
    const extension = name => name.split(".").pop().toLowerCase();
    const isImage = name => ["jpg", "jpeg", "png"].includes(extension(name));
    const files = () => db.storage.from("announcements");

    async function showAnnouncements(list, canRemove) {
        const { data, error } = await db.from("announcements").select("*").order("created_at", { ascending: false }).limit(20);
        if (error) return void (list.innerHTML = `<p>${esc(error.message)}</p>`);
        list.innerHTML = !data.length ? `<p class="empty-note">No announcements yet.</p>`
            : data.map(a => `<article class="announcement${Date.now() - new Date(a.created_at) < 7 * 86400000 ? " fresh" : ""}">
                <header><strong>${esc(a.title)}</strong>
                <small>${esc(a.author_name)} to ${esc(a.delivery_unit || "all alumni")}, ${esc(formatDate(a.created_at))}</small></header>
                <p>${esc(a.body)}</p>
                <div class="attachments">${(a.attachments || []).map(f => `<a data-path="${esc(f.path)}" target="_blank" rel="noopener">${
                    isImage(f.path) ? `<img alt="${esc(f.name)}">` : `<span>${esc(f.name)}</span>`}</a>`).join("")}</div>
                ${canRemove(a) ? `<button type="button" class="link-button" data-delete="${esc(a.id)}">Delete</button>` : ""}</article>`).join("");
        list.items = data;
        list.querySelectorAll("[data-path]").forEach(async link => {
            const signed = await files().createSignedUrl(link.dataset.path, 3600);
            if (!signed.data) return;
            link.href = signed.data.signedUrl;
            const image = link.querySelector("img");
            if (image) image.src = signed.data.signedUrl;
        });
    }

    async function emailAlumni(id) {
        const { data, error } = await db.functions.invoke("notify-announcement", { body: { id } });
<<<<<<< Updated upstream
        if (!error) return showNotification("Announcement Sent", `Emailed to ${data?.sent ?? 0} alumni.`);
        const detail = await error.context?.json?.().catch(() => null);
        showNotification("Posted, but Not Emailed", detail?.error || error.message, "error");
=======
        if (!error) return showNotification("Announcement Sent", `Emailed to ${data.sent} verified alumni. They can also see it in their accounts.`);
        const detail = await error.context?.json?.().catch(() => null);
        showNotification("Posted, Email Not Sent", detail?.error || "The email notice is not set up yet.", "error");
>>>>>>> Stashed changes
    }

    function composer(page) {
        const head = currentUser.role === "head";
        const audience = head ? "all alumni" : "your college's alumni";
        page.replaceChildren(node(`<div class="page-heading"><div><h2>Announcements</h2><p>Send updates, photos and files to ${audience}.</p></div></div>`),
            node(`<div class="announcement-layout">
            <form class="compose">
                <h3>New announcement</h3>
                <label>Subject<input name="title" maxlength="100" placeholder="What is this about?" required></label>
                <label>Message<textarea name="body" maxlength="1000" rows="6" placeholder="Write your message" required></textarea></label>
                <small class="counter">0 / 1000</small>
                <label class="drop">Add photos or files<span>Up to 4, 5 MB each: JPG, PNG, PDF, DOCX, XLSX</span><input type="file" multiple accept=".jpg,.jpeg,.png,.pdf,.docx,.xlsx"></label>
                <ul class="chosen"></ul>
                <button type="submit" class="btn btn-primary">Send to ${audience}</button>
            </form>
            <section><h3>Sent</h3><div class="announcement-list"></div></section></div>`));

        const form = page.querySelector("form"), list = page.querySelector(".announcement-list");
        const picker = form.querySelector("[type=file]"), chosenList = form.querySelector(".chosen");
        let chosen = [];
        const reload = () => showAnnouncements(list, a => head || a.created_by === currentUser.id);

        function drawChosen() {
            chosenList.replaceChildren(...chosen.map((file, index) => {
                const item = node(`<li><span></span><button type="button" class="link-button">Remove</button></li>`);
                item.firstChild.textContent = file.name;
                if (isImage(file.name)) item.prepend(Object.assign(document.createElement("img"), { src: URL.createObjectURL(file), alt: "" }));
                item.querySelector("button").addEventListener("click", () => { chosen.splice(index, 1); drawChosen(); });
                return item;
            }));
        }
        picker.addEventListener("change", () => {
            const added = [...picker.files];
            picker.value = "";
            if (added.some(f => !allowed.includes(extension(f.name)) || f.size > 5 * 1024 * 1024)) {
                return showNotification("File Not Added", "Use JPG, PNG, PDF, DOCX or XLSX, up to 5 MB each.", "error");
            }
            if (chosen.length + added.length > 4) return showNotification("Too Many Files", "Attach up to 4 files.", "error");
            chosen.push(...added);
            drawChosen();
        });
        form.body.addEventListener("input", () => { form.querySelector(".counter").textContent = `${form.body.value.length} / 1000`; });

        form.addEventListener("submit", async event => {
            event.preventDefault();
            const button = form.querySelector("[type=submit]");
            const title = form.title.value.trim(), body = form.body.value.trim();
            if (!title || !body) return showNotification("Not Sent", "Enter a subject and a message.", "error");
            button.disabled = true;
            const attachments = [];
            try {
                const { data: auth } = await db.auth.getUser();
                for (const file of chosen) {
                    const path = `${auth.user.id}/${crypto.randomUUID()}.${extension(file.name)}`;
                    const uploaded = await files().upload(path, file);
                    if (uploaded.error) throw uploaded.error;
                    attachments.push({ path, name: file.name });
                }
                const { data: saved, error } = await db.from("announcements").insert({ title, body, attachments,
                    author_name: currentUser.name, delivery_unit: head ? null : currentUser.deliveryUnit }).select("id").single();
                if (error) throw error;
                emailAlumni(saved.id);
                form.reset();
                chosen = [];
                drawChosen();
                form.querySelector(".counter").textContent = "0 / 1000";
                showNotification("Announcement Posted", "Sending the email notice...");
                emailAlumni(saved.id);
                reload();
            } catch (error) {
                if (attachments.length) await files().remove(attachments.map(f => f.path));
                showNotification("Not Sent", error.message, "error");
            } finally {
                button.disabled = false;
            }
        });

        list.addEventListener("click", async event => {
            const button = event.target.closest("[data-delete]");
            if (!button) return;
            if (!button.dataset.sure) { button.dataset.sure = "1"; button.textContent = "Click again to delete"; return; }
            const item = list.items.find(a => a.id === button.dataset.delete);
            const { error } = await db.from("announcements").delete().eq("id", item.id);
            if (error) showNotification("Not Deleted", error.message, "error");
            else if (item.attachments?.length) await files().remove(item.attachments.map(f => f.path));
            reload();
        });
        reload();
    }

    function staff() {
        const home = $(currentUser.role === "head" ? "headDashboard" : "coordinatorHome");
        notice(home);
        composer($("announcementsPage"));
        const head = currentUser.role === "head";
        // The Head chooses coordinators; coordinators choose whether to send to the Head.
        $("shareGroup").classList.toggle("hidden", !head);
        $("importDocumentVisibilityGroup").classList.toggle("hidden", head);
    }

    function alumni(account) {
        let panel = $("alumniAnnouncements");
        if (!panel) {
            panel = node(`<div id="alumniAnnouncements" class="portal-panel"><h3>Announcements</h3><div></div></div>`);
            $("portalFeed").append(panel);
        }
        showAnnouncements(panel.lastElementChild, () => false);
    }

    /* ---------- Import form fields ---------- */
    document.addEventListener("DOMContentLoaded", () => {
        const fileGroup = $("importDocumentFile").closest(".form-group") || $("importDocumentFile").parentNode;
        fileGroup.before(
            node(`<div class="form-group"><label for="importSubject">Subject</label><input id="importSubject" maxlength="100" required></div>`),
            node(`<div class="form-group"><label for="importDescription">Description (up to 100 characters)</label><textarea id="importDescription" maxlength="100" rows="2"></textarea></div>`),
            node(`<div id="shareGroup" class="form-group hidden"><label for="importShare">Share with</label><select id="importShare"><option value="">Head office only</option><option value="coordinators">Coordinators</option></select></div>`),
            node(`<div id="sendToGroup" class="form-group hidden"><label for="importSendTo">Department</label><select id="importSendTo"><option value="">Select department</option><option value="All Delivery Units">All coordinators</option></select></div>`));
        $("importShare").addEventListener("change", () => {
            const toCoordinators = $("importShare").value === "coordinators";
            $("sendToGroup").classList.toggle("hidden", !toCoordinators);
            $("importSendTo").required = toCoordinators;
            if (!toCoordinators) $("importSendTo").value = "";
        });
        // A cleared form goes back to the first step.
        $("importDocumentForm").addEventListener("reset", () => setTimeout(() => $("importShare").dispatchEvent(new Event("change"))));
        // The visibility choice is hidden for the Head, so it must not block the form.
        $("importDocumentForm").querySelector("[type=submit]").addEventListener("click", () => {
            $("importDocumentVisibility").required = currentUser?.role === "coordinator";
        });
        window.AlumniData.deliveryUnits.forEach(u => $("importSendTo").add(new Option(u.name, u.name)));
    });

    window.AlumniUpdates = Object.freeze({ staff, alumni });
})();

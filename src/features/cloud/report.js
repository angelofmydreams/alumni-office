/* Employability monitoring for staff, with downloadable PDF reports on the office letterhead. */
(function () {
    const db = window.AlumniCloud;
    const esc = value => AlumniHtml.escape(value);
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const isEmployed = a => /^(yes|true)/i.test(String(a.currentlyEmployed));
    const sectorOf = a => String(a.employmentSector || a.rawEmploymentSector || "");
    const fullName = p => [`${p.last_name},`, p.first_name, p.middle_name, p.suffix].filter(Boolean).join(" ");

    async function allRows(table) {
        const rows = [];
        for (let from = 0; ; from += 1000) {
            const { data, error } = await db.from(table).select("*").range(from, from + 999);
            if (error) throw error;
            rows.push(...data);
            if (data.length < 1000) return rows;
        }
    }

    /* Total graduates per program and batch, kept online so the Head's report matches the coordinator's form. */
    let totals = {};
    const totalKey = (unit, program, year) => getProgramGraduateTotalKey(unit, program, year); // the form's key

    const localTotals = () => getProgramGraduateTotals();

    async function saveTotal(unit, program, year, total) {
        const id = totalKey(unit, program, year);
        totals[id] = total;
        const row = { kind: "graduates", id, delivery_unit: unit, data: { total }, updated_at: new Date().toISOString() };
        const { error } = await db.from("office_records").upsert(row, { onConflict: "kind,id" });
        if (error) showNotification("Saved on This Computer Only", "The Head will not see this total yet. The database needs one update.", "error");
    }

    async function loadTotals() {
        const { data, error } = await db.from("office_records").select("*").eq("kind", "graduates");
        const online = Object.fromEntries((error ? [] : data).map(r => [r.id, Number(r.data.total)]));
        const local = localTotals();
        totals = { ...local, ...online };
        // Totals a coordinator typed before they were shared online are sent now.
        if (!error && currentUser.role === "coordinator") {
            const unit = currentUser.deliveryUnit;
            const missing = Object.entries(local)
                .filter(([id, total]) => id.startsWith(`${unit}|||`) && Number(total) > 0 && !(id in online))
                .map(([id, total]) => ({ kind: "graduates", id, delivery_unit: unit, data: { total: Number(total) }, updated_at: new Date().toISOString() }));
            if (missing.length) {
                const sent = await db.from("office_records").upsert(missing, { onConflict: "kind,id" });
                if (sent.error) console.error("Graduate totals not shared:", sent.error);
            }
        }
        // The form reads this browser's copy.
        localStorage.setItem("alumniProgramGraduateTotals", JSON.stringify(totals));
    }

    // The access rules give a coordinator only their own Delivery Unit.
    async function load() {
        const [alumni, reports] = await Promise.all([allRows("alumni"), allRows("employability_reports")]);
        const byId = new Map(reports.map(r => [r.alumni_id, r]));
        return alumni.filter(a => a.status === "approved").map(a => ({ ...a, report: byId.get(a.user_id) || null }));
    }

    function filtered(people, f) {
        return people.filter(p => {
            if (f.unit && p.delivery_unit !== f.unit) return false;
            if (f.program && p.program !== f.program) return false;
            if (f.batch && String(p.graduation_year) !== f.batch) return false;
            if (f.status === "none") return !p.report;
            if (f.status && (!p.report || isEmployed(p.report.answers) !== (f.status === "employed"))) return false;
            if (f.year || f.month !== "") {
                if (!p.report) return false;
                const date = new Date(p.report.updated_at);
                if (f.year && date.getFullYear() !== Number(f.year)) return false;
                if (f.month !== "" && date.getMonth() !== Number(f.month)) return false;
            }
            return true;
        });
    }

    function byProgram(people) {
        const groups = new Map();
        people.forEach(p => {
            const g = groups.get(p.program) || { program: p.program, alumni: 0, submitted: 0, employed: 0, government: 0, private: 0 };
            g.alumni += 1;
            if (p.report) {
                g.submitted += 1;
                if (isEmployed(p.report.answers)) {
                    g.employed += 1;
                    if (/gov|public/i.test(sectorOf(p.report.answers))) g.government += 1;
                    else if (/private/i.test(sectorOf(p.report.answers))) g.private += 1;
                }
            }
            groups.set(p.program, g);
        });
        return [...groups.values()].sort((a, b) => a.program.localeCompare(b.program));
    }

    const percent = (part, whole) => whole ? `${Math.round(part / whole * 100)}%` : "-";

    async function pdf(title, subtitle, head, body) {
        // head is null when the caller draws its own tables: body is then a function.
        const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
        const width = head ? 180 / head.reduce((sum, c) => sum + c[1], 0) : 0;
        let y = 56;
        const line = (cells, bold) => {
            doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(8.5);
            const wrapped = cells.map((cell, i) => doc.splitTextToSize(String(cell), head[i][1] * width - 2));
            const height = Math.max(...wrapped.map(w => w.length)) * 4 + 2.5;
            if (y + height > 255) { doc.addPage(); y = 56; line(head.map(c => c[0]), true); doc.setFont("helvetica", bold ? "bold" : "normal"); }
            let x = 15;
            wrapped.forEach((text, i) => { doc.text(text, x, y); x += head[i][1] * width; });
            y += height;
        };
        doc.setFont("helvetica", "bold").setFontSize(13).text(title, 105, y, { align: "center" });
        doc.setFont("helvetica", "normal").setFontSize(9.5);
        const lines = doc.splitTextToSize(subtitle, 175);
        doc.text(lines, 105, y + 6, { align: "center" });
        y += 12 + lines.length * 4.5;
        if (head) {
            line(head.map(c => c[0]), true);
            doc.line(15, y - 4, 195, y - 4);
            body.forEach(row => line(row.cells || row, row.bold));
        } else body(doc);

        const { PDFDocument } = window.PDFLib;
        const template = await PDFDocument.load(await (await fetch("templates/office-survey-report-template.pdf")).arrayBuffer());
        const content = await PDFDocument.load(doc.output("arraybuffer"));
        const final = await PDFDocument.create();
        const background = await final.embedPage(template.getPage(0));
        const size = template.getPage(0).getSize();
        for (const source of content.getPages()) {
            const page = final.addPage([size.width, size.height]);
            const area = { x: 0, y: 0, width: size.width, height: size.height };
            page.drawPage(background, area);
            page.drawPage(await final.embedPage(source), area);
        }
        const url = URL.createObjectURL(new Blob([await final.save()], { type: "application/pdf" }));
        const name = `${title.toLowerCase().replace(/\W+/g, "-")}-${new Date().toISOString().slice(0, 10)}.pdf`;
        Object.assign(document.createElement("a"), { href: url, download: name }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    const items = [["Total Number of Graduates", "graduates"], ["With Verified Alumni Account", "accounts"], ["No. of Alumni Responses", "numberGraduates"],
        ["Alumni Not Yet Responded", "notResponded"], ["Employed", "employed"], ["Self-Employed", "selfEmployed"],
        ["Further Studies", "furtherStudies"], ["Seeking Employment", "seekingEmployment"],
        ["Not Seeking Employment", "notSeekingEmployment"], ["Employment Related to Degree", "employmentRelatedDegree"],
        ["Public / Government", "publicEmployed"], ["Private", "privateEmployed"], ["Other Status", "otherEmploymentStatusCount"],
        ["Employability Rate (%)", "rate"]];

    // One column per program and batch, with the same labels and formula as the Computed Employability Data form.
    function summaryColumns(people, f) {
        const groups = new Map();
        const add = (unit, program, year) => {
            const key = totalKey(unit, program, year);
            if (!groups.has(key)) groups.set(key, { key, unit, program, year, records: [], people: [] });
            return groups.get(key);
        };
        people.forEach(p => {
            const group = add(p.delivery_unit, p.program, p.graduation_year);
            group.people.push(p);
            if (p.report) group.records.push(p.report.answers);
        });
        // A batch with a saved total but no registered alumni still counts.
        const narrowed = f.status || f.year || f.month !== "";
        if (!narrowed) Object.keys(totals).forEach(key => {
            const [unit, program, year] = key.split("|||");
            if (totals[key] && (!f.unit || unit === f.unit) && (!f.program || program === f.program) && (!f.batch || year === f.batch)) {
                add(unit, program, year);
            }
        });
        const finish = (label, records, graduates, people) => {
            const s = tallyEmployability(records);
            return { label, records, graduates, people, values: { ...s, accounts: people.length,
                graduates: graduates || "Not set",
                notResponded: graduates ? Math.max(graduates - s.numberGraduates, 0) : "-",
                rate: graduates && !f.status ? calculateEmployabilityRate(graduates, s.employed + s.selfEmployed).toFixed(2) : "-" } };
        };
        const columns = [...groups.values()]
            .sort((a, b) => a.program.localeCompare(b.program) || a.year - b.year)
            .map(g => finish(`${g.program}\nBatch ${g.year}`, g.records, totals[g.key] || 0, g.people));
        if (columns.length > 1) {
            const complete = columns.every(c => c.graduates);
            columns.push(finish("TOTAL", columns.flatMap(c => c.records),
                complete ? columns.reduce((sum, c) => sum + c.graduates, 0) : 0, columns.flatMap(c => c.people)));
        }
        return columns;
    }

    function summaryPdf(people, subtitle, f) {
        const columns = summaryColumns(people, f);
        return pdf("ALUMNI EMPLOYABILITY REPORT", subtitle, null, doc => {
            let y = 62 + doc.splitTextToSize(subtitle, 175).length * 4.5;
            for (let i = 0; i < columns.length; i += 3) {
                const group = columns.slice(i, i + 3);
                if (i && y > 160) { doc.addPage(); y = 56; }
                doc.autoTable({
                    head: [["Computed Employability Data", ...group.map(c => c.label)]],
                    body: items.map(([label, name]) => [label, ...group.map(c => c.values[name])]),
                    startY: y, theme: "grid", margin: { left: 15, right: 15, top: 56, bottom: 40 },
                    styles: { fontSize: 8, cellPadding: 1.4 }, columnStyles: { 0: { cellWidth: 55 } },
                    headStyles: { fillColor: [112, 11, 16], textColor: 255 }
                });
                y = doc.lastAutoTable.finalY + 8;
            }
            const answered = people.filter(p => p.report).sort((a, b) => fullName(a).localeCompare(fullName(b)));
            if (y > 225) { doc.addPage(); y = 56; }
            doc.autoTable({
                head: [["Alumni who answered", "Program", "Batch", "Employment"]],
                body: answered.length ? answered.map(p => [fullName(p), p.program, p.graduation_year, p.report.answers.employmentStatus || "-"])
                    : [["No alumni have answered yet.", "", "", ""]],
                startY: y, theme: "grid", margin: { left: 15, right: 15, top: 56, bottom: 40 },
                styles: { fontSize: 8, cellPadding: 1.4 }, headStyles: { fillColor: [112, 11, 16], textColor: 255 }
            });
        });
    }

    function informationPdf(people, subtitle) {
        const rows = [...people].sort((a, b) => fullName(a).localeCompare(fullName(b))).map(p => {
            const a = p.report?.answers;
            return [fullName(p), `${p.program} (${p.graduation_year})`, `${p.contact}\n${p.email}`, p.address,
                !a ? "Not yet submitted" : isEmployed(a)
                    ? ["Employed", a.jobPosition, a.companyAgency || a.businessName].filter(Boolean).join(", ") : "Not employed"];
        });
        return pdf("ALUMNI INFORMATION REPORT", subtitle,
            [["Name", 2.2], ["Program", 2], ["Contact", 2.2], ["Address", 2.2], ["Employment", 1.8]], rows);
    }

    let loaded = null; // the Head's last loaded alumni, for the Monitoring Matrix

    function progress(unit, year) {
        if (!loaded) return null;
        const members = loaded.filter(p => p.delivery_unit === unit && (!year || String(p.graduation_year) === String(year)));
        return { total: members.length, done: members.filter(p => p.report).length, programs: byProgram(members) };
    }

    /* Per-college progress, opened from the Monitoring Matrix. */
    function viewUnit(unit) {
        if (!loaded) return showNotification("Please Wait", "The alumni records are still loading.", "error");
        const members = loaded.filter(p => p.delivery_unit === unit);
        const unique = key => [...new Set(members.map(p => String(p[key])))].sort();
        const options = list => list.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join("");
        const modal = document.createElement("div");
        modal.className = "modal show active matrix-modal-wrap";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-label", "Employability progress");
        modal.innerHTML = `<div class="modal-content matrix-modal"><div class="modal-header"><h2>${esc(unit)}</h2>
            <button type="button" class="modal-close" aria-label="Close">&times;</button></div>
            <form class="modal-body"><div class="report-filters">
                <label>Show by<select name="group"><option value="program">Program</option><option value="graduation_year">Year / batch</option></select></label>
                <label>Program<select name="program"><option value="">All</option>${options(unique("program"))}</select></label>
                <label>Year / batch<select name="batch"><option value="">All</option>${options(unique("graduation_year").reverse())}</select></label>
            </div><div class="matrix-result"></div></form></div>`;
        const form = modal.querySelector("form");
        const year = document.getElementById("monitoringYear")?.value || "";
        if (unique("graduation_year").includes(year)) form.elements.batch.value = year;
        const draw = () => {
            const { group, program, batch } = Object.fromEntries(new FormData(form));
            const chosen = members.filter(p => (!program || p.program === program) && (!batch || String(p.graduation_year) === batch));
            const groups = new Map();
            chosen.forEach(p => {
                const key = group === "program" ? p.program : `Batch ${p.graduation_year}`;
                groups.set(key, [...(groups.get(key) || []), p]);
            });
            const sent = chosen.filter(p => p.report);
            const totals = [["Verified accounts", chosen.length], ["Submitted", sent.length], ["Employed", sent.filter(p => isEmployed(p.report.answers)).length]];
            form.querySelector(".matrix-result").innerHTML = !chosen.length ? "<p>No verified alumni match these filters.</p>"
                : `<div class="matrix-totals">${totals.map(([label, n]) => `<div><strong>${n}</strong><span>${label}</span></div>`).join("")}</div><div>`
                + [...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([name, list]) => {
                    const done = list.filter(p => p.report);
                    const employed = done.filter(p => isEmployed(p.report.answers)).length;
                    const percent = Math.round(done.length / list.length * 100);
                    return `<div class="progress-row"><span>${esc(name)}</span>
                        <div class="progress-bar" role="progressbar" aria-label="${esc(name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div>
                        <small><b>${percent}%</b> · ${done.length}/${list.length} submitted, ${employed} employed</small></div>`;
                }).join("") + "</div>";
        };
        form.addEventListener("change", draw);
        form.addEventListener("submit", event => event.preventDefault());
        const onKey = event => { if (event.key === "Escape") close(); };
        const close = () => {
            document.removeEventListener("keydown", onKey);
            modal.classList.add("closing");
            setTimeout(() => modal.remove(), 180);
        };
        modal.querySelector(".modal-close").addEventListener("click", close);
        modal.addEventListener("click", event => { if (event.target === modal) close(); });
        document.addEventListener("keydown", onKey);
        document.body.append(modal);
        draw();
    }
    document.addEventListener("click", event => {
        const button = event.target.closest("[data-view-unit]");
        if (button) viewUnit(button.dataset.viewUnit);
    });

    async function refreshMatrix() {
        try { loaded = await load(); populateMonitoringMatrix(); } catch (error) { console.error(error); }
    }

    async function mount(page) {
        page.querySelector(".employment-report")?.remove();
        const head = currentUser.role === "head";
        const card = Object.assign(document.createElement("form"), { className: "card employment-report" });
        card.innerHTML = `<div class="card-header"><h3>Employability monitoring</h3></div><div class="card-body"><p>Loading...</p></div>`;
        const heading = page.querySelector(".page-heading");
        head && heading ? heading.after(card) : page.append(card);
        const body = card.querySelector(".card-body");
        let people;
        try { people = await load(); await loadTotals(); if (head) { loaded = people; populateHeadEmployability(); populateMonitoringMatrix(); } } catch (error) { body.textContent = error.message; return; }

        // Programs and batches with a saved total can be chosen even before anyone registers.
        const saved = Object.keys(totals).map(id => id.split("|||")).filter(([unit]) => head || unit === currentUser.deliveryUnit);
        const unique = key => [...new Set([...people.map(p => String(p[key])), ...saved.map(k => k[key === "program" ? 1 : 2])])].sort();
        const select = (name, label, items, all) => `<label>${label}<select name="${name}">${all === null ? "" : `<option value="">${all}</option>`}${
            items.map(i => { const [value, text] = Array.isArray(i) ? i : [i, i]; return `<option value="${esc(value)}">${esc(text)}</option>`; }).join("")}</select></label>`;
        const thisYear = new Date().getFullYear();
        body.innerHTML = `<div class="report-filters">
            ${head ? select("unit", "Delivery Unit", window.AlumniData.deliveryUnits.map(u => u.name), "All") : ""}
            ${select("program", "Program", unique("program"), "All")}
            ${select("batch", "Year graduated", unique("graduation_year").reverse(), "All")}
            ${select("year", "Report year", [0, 1, 2, 3, 4].map(n => thisYear - n), "Any")}
            ${select("month", "Report month", months.map((m, i) => [i, m]), "Any")}
            ${select("status", "Status", [["employed", "Employed"], ["unemployed", "Not employed"], ["none", "Not yet submitted"]], "All")}
            </div>
            <div class="report-actions">
                <button type="button" class="btn btn-primary" data-pdf="summary"><i class="fa-solid fa-download" aria-hidden="true"></i> Download employability report (PDF)</button>
                <button type="button" class="btn btn-outline" data-pdf="information"><i class="fa-solid fa-download" aria-hidden="true"></i> Download alumni information (PDF)</button>
            </div>`;

        const value = name => card.elements[name]?.value || "";
        const filters = () => ({ unit: head ? value("unit") : currentUser.deliveryUnit, program: value("program"),
            batch: value("batch"), year: value("year"), month: value("month"), status: value("status") });

        card.addEventListener("submit", event => event.preventDefault());
        card.addEventListener("click", async event => {
            const type = event.target.closest("[data-pdf]")?.dataset.pdf;
            if (!type) return;
            const f = filters();
            const chosen = filtered(people, f);
            // A batch with a saved total still gets a summary when nobody has registered yet.
            if (!chosen.length && !(type === "summary" && summaryColumns(chosen, f).length)) return showNotification("No Records", "No approved alumni match these filters.", "error");
            const subtitle = [f.unit || "All Delivery Units", f.program, f.batch && `Graduated ${f.batch}`,
                (f.year || f.month !== "") && `Reports of ${f.month === "" ? "" : months[f.month]} ${f.year}`.trim(),
                value("status") && card.elements.status.selectedOptions[0].textContent].filter(Boolean).join(" | ");
            try {
                await (type === "summary" ? summaryPdf : informationPdf)(chosen, subtitle, f);
            } catch (error) {
                console.error(error);
                showNotification("Report Not Generated", error.message, "error");
            }
        });
    }

    function staff() {
        const id = currentUser.role === "head" ? "headEmployability" : "submitEmployability";
        const page = document.getElementById(id);
        mount(page);
        // Fresh numbers whenever the Head opens or refreshes the matrix.
        if (currentUser.role === "head") {
            document.querySelectorAll('[data-page="monitoringMatrix"], #refreshMonitoring').forEach(el => {
                el.removeEventListener("click", refreshMatrix);
                el.addEventListener("click", refreshMatrix);
            });
        }
        // Reload the numbers each time the page is opened.
        document.querySelectorAll(`.sidebar-link[data-page="${id}"]`).forEach(link => { link.onclick = () => mount(page); });
    }

    window.AlumniReport = Object.freeze({ staff, saveTotal, progress });
})();

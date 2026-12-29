/* Ongoing employability monitoring and PDF / Excel (CSV) reports.
   The database access rules decide whose records load: the Head sees all, a coordinator sees their college. */
(function () {
    const db = window.AlumniCloud;
    const esc = value => AlumniHtml.escape(value);
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const data = { alumni: [], reports: new Map() };

    async function allRows(table, filter) {
        const rows = [];
        for (let from = 0; ; from += 1000) {
            let query = db.from(table).select("*").range(from, from + 999);
            if (filter) query = filter(query);
            const { data: page, error } = await query;
            if (error) throw error;
            rows.push(...page);
            if (page.length < 1000) return rows;
        }
    }

    async function load() {
        const [alumni, reports] = await Promise.all([
            allRows("alumni", q => q.eq("status", "approved").order("user_id")),
            allRows("employability_reports", q => q.order("alumni_id"))
        ]);
        data.alumni = alumni;
        data.reports = new Map(reports.map(r => [r.alumni_id, r]));
    }

    const yes = value => /^(yes|true)/i.test(String(value || ""));
    const answers = a => a.report?.answers || {};
    const employed = a => Boolean(a.report) && yes(answers(a).currentlyEmployed);
    const sector = a => String(answers(a).employmentSector || answers(a).rawEmploymentSector || "");
    const nameOf = a => `${a.last_name}, ${a.first_name}${a.middle_name ? " " + a.middle_name : ""}${a.suffix ? " " + a.suffix : ""}`;
    const workStatus = a => !a.report ? "No answer yet" : employed(a)
        ? (answers(a).employmentStatus === "Self-Employed" ? "Self-employed" : "Employed") : "Not employed";
    const job = a => employed(a) ? [answers(a).jobPosition, answers(a).companyAgency || answers(a).businessName].filter(Boolean).join(", ") : "";
    const percent = (part, whole) => whole ? `${Math.round(part / whole * 100)}%` : "0%";
    const date = value => value ? new Date(value).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "";

    // Approved alumni matching the filters. An answer outside the chosen period counts as no answer.
    function select(f) {
        return data.alumni
            .filter(a => (!f.unit || a.delivery_unit === f.unit) && (!f.program || a.program === f.program)
                && (!f.batch || String(a.graduation_year) === f.batch) && (!f.sex || a.sex === f.sex))
            .map(a => {
                let report = data.reports.get(a.user_id);
                if (report && (f.year || f.month !== "")) {
                    const updated = new Date(report.updated_at);
                    if ((f.year && String(updated.getFullYear()) !== f.year) || (f.month !== "" && String(updated.getMonth()) !== f.month)) report = null;
                }
                return { ...a, report };
            })
            .sort((x, y) => nameOf(x).localeCompare(nameOf(y)));
    }

    function totals(list) {
        const answered = list.filter(a => a.report), working = answered.filter(employed);
        return {
            alumni: list.length, answered: answered.length, employed: working.length,
            self: working.filter(a => answers(a).employmentStatus === "Self-Employed").length,
            government: working.filter(a => /gov|public/i.test(sector(a))).length,
            private: working.filter(a => /private/i.test(sector(a))).length,
            related: working.filter(a => yes(answers(a).employmentRelatedDegree)).length
        };
    }

    function byProgram(list) {
        const groups = new Map();
        list.forEach(a => groups.set(a.program, [...(groups.get(a.program) || []), a]));
        return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([program, members]) => ({ program, ...totals(members) }));
    }

    const byStatus = (list, status) => status === "" ? list : list.filter(a =>
        status === "answered" ? a.report : status === "missing" ? !a.report : status === "employed" ? employed(a) : a.report && !employed(a));

    /* ---------- Files ---------- */
    function save(blob, name) {
        const url = URL.createObjectURL(blob);
        Object.assign(document.createElement("a"), { href: url, download: name }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function describe(f) {
        return [f.unit || "All Delivery Units", f.program || "All programs", f.batch ? `Batch ${f.batch}` : "All batches",
            f.year || f.month !== "" ? `Answered: ${f.month === "" ? "" : months[f.month] + " "}${f.year || "(any year)"}` : "Answered: any time",
            f.sex ? `Sex: ${f.sex}` : ""].filter(Boolean).join("  |  ");
    }

    // Draws the pages with jsPDF, then lays them over the office letterhead.
    async function pdf(name, title, f, content) {
        const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
        doc.setFont("helvetica", "bold").setFontSize(13).text(title, 105, 54, { align: "center" });
        doc.setFont("helvetica", "normal").setFontSize(9);
        const scope = doc.splitTextToSize(describe(f), 178);
        doc.text(scope, 105, 60, { align: "center" });
        let y = 60 + scope.length * 4 + 2;
        const table = (head, body, options = {}) => {
            doc.autoTable({
                head: [head], body, startY: y, theme: "grid", margin: { left: 15, right: 15, top: 52, bottom: 42 },
                styles: { fontSize: 8, cellPadding: 1.6, overflow: "linebreak" },
                headStyles: { fillColor: [112, 11, 16], textColor: 255 }, ...options
            });
            y = doc.lastAutoTable.finalY + 7;
        };
        const room = needed => { if (y + needed > 250) { doc.addPage(); y = 54; } };
        content(table, doc, room);
        room(30);
        doc.setFontSize(9);
        doc.text(`Generated by ${currentUser.name} on ${date(new Date())}`, 15, y + 2);
        doc.text("Prepared by:", 15, y + 12); doc.text("Noted by:", 115, y + 12);
        doc.line(15, y + 24, 80, y + 24); doc.line(115, y + 24, 180, y + 24);

        const { PDFDocument } = window.PDFLib;
        const template = await PDFDocument.load(await (await fetch("templates/office-survey-report-template.pdf")).arrayBuffer());
        const body = await PDFDocument.load(doc.output("arraybuffer"));
        const final = await PDFDocument.create();
        const background = await final.embedPage(template.getPage(0));
        const size = template.getPage(0).getSize();
        for (const source of body.getPages()) {
            const page = final.addPage([size.width, size.height]);
            const area = { x: 0, y: 0, width: size.width, height: size.height };
            page.drawPage(background, area);
            page.drawPage(await final.embedPage(source), area);
        }
        save(new Blob([await final.save()], { type: "application/pdf" }), `${name}-${new Date().toISOString().slice(0, 10)}.pdf`);
    }

    function employabilityPdf(f) {
        const list = select(f), t = totals(list);
        const times = new Map();
        list.filter(employed).forEach(a => {
            const key = answers(a).timeToFirstJob || "Not stated";
            times.set(key, (times.get(key) || 0) + 1);
        });
        return pdf("Employability-Report", "ALUMNI EMPLOYABILITY REPORT", f, table => {
            table(["Summary", "Count", "Percentage"], [
                ["Verified alumni", t.alumni, ""],
                ["Answered the employability report", t.answered, percent(t.answered, t.alumni) + " of alumni"],
                ["Employed (including self-employed)", t.employed, percent(t.employed, t.answered) + " of answers"],
                ["Self-employed", t.self, percent(t.self, t.employed) + " of employed"],
                ["Government / public sector", t.government, percent(t.government, t.employed) + " of employed"],
                ["Private sector", t.private, percent(t.private, t.employed) + " of employed"],
                ["Job related to degree", t.related, percent(t.related, t.employed) + " of employed"]
            ]);
            table(["Program", "Alumni", "Answered", "Employed", "Rate", "Gov't", "Private", "Related"],
                byProgram(list).map(p => [p.program, p.alumni, p.answered, p.employed, percent(p.employed, p.answered), p.government, p.private, p.related]),
                { columnStyles: { 0: { cellWidth: 68 } } });
            if (times.size) table(["Time to first job", "Employed alumni"], [...times]);
        });
    }

    function alumniPdf(f, status) {
        const list = byStatus(select(f), status);
        return pdf("Alumni-Information", "ALUMNI INFORMATION REPORT", f, (table, doc) => {
            table(["#", "Name / Student No.", "Program / Batch", "Contact / Email", "Employment"],
                list.map((a, i) => [i + 1, `${nameOf(a)}\n${a.student_number || ""}`, `${a.program}\nBatch ${a.graduation_year}`,
                    `${a.contact || ""}\n${a.email}`, [workStatus(a), job(a)].filter(Boolean).join("\n")]),
                { columnStyles: { 0: { cellWidth: 9 }, 1: { cellWidth: 40 }, 2: { cellWidth: 45 }, 3: { cellWidth: 46 } } });
            doc.setFontSize(8).text("Confidential: contains personal data protected by the Data Privacy Act of 2012.", 15, doc.lastAutoTable.finalY + 4);
        });
    }

    function csv(f, status) {
        const head = ["Last name", "First name", "Middle name", "Sex", "Student number", "College", "Program", "Batch", "Contact", "Email", "Address",
            "Employment", "Position", "Company", "Sector", "Related to degree", "Date answered"];
        const rows = byStatus(select(f), status).map(a => [a.last_name, a.first_name, a.middle_name, a.sex, a.student_number, a.delivery_unit, a.program,
            a.graduation_year, a.contact, a.email, a.address, workStatus(a), ...(employed(a) ? [answers(a).jobPosition,
            answers(a).companyAgency || answers(a).businessName, sector(a), answers(a).employmentRelatedDegree] : ["", "", "", ""]), date(a.report?.updated_at)]);
        // A leading =, +, - or @ would be run as a formula by Excel.
        const cell = value => `"${String(value ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
        save(new Blob(["\ufeff" + [head, ...rows].map(row => row.map(cell).join(",")).join("\r\n")], { type: "text/csv" }),
            `alumni-${new Date().toISOString().slice(0, 10)}.csv`);
    }

    /* ---------- Screen ---------- */
    const options = list => list.map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`).join("");
    const unique = values => [...new Set(values.filter(Boolean))].sort();

    function mount(page) {
        page.querySelector(".monitor")?.remove();
        const head = currentUser.role === "head";
        const unit = head ? "" : currentUser.deliveryUnit;
        const units = window.AlumniData.deliveryUnits;
        const thisYear = new Date().getFullYear();
        const box = Object.assign(document.createElement("div"), { className: "monitor" });
        box.innerHTML = `<div class="page-heading"><div><h2>Employability Monitoring</h2>
                <p>Updates as verified alumni answer. ${head ? "All colleges." : esc(unit) + "."}</p></div>
                <button type="button" class="btn btn-outline" data-refresh><i class="fa-solid fa-rotate"></i> Refresh</button></div>
            <form class="card"><div class="card-body"><div class="report-filters">
                ${head ? `<label>College<select name="unit"><option value="">All colleges</option>${options(units.map(u => [u.name, u.name]))}</select></label>` : ""}
                <label>Program<select name="program"></select></label>
                <label>Batch (year graduated)<select name="batch"></select></label>
                <label>Year answered<select name="year"><option value="">Any year</option>${options([0, 1, 2, 3, 4].map(n => [thisYear - n, thisYear - n]))}</select></label>
                <label>Month answered<select name="month"><option value="">Any month</option>${options(months.map((m, i) => [i, m]))}</select></label>
                <label>Sex<select name="sex"><option value="">All</option>${options([["Male", "Male"], ["Female", "Female"]])}</select></label>
            </div></div></form>
            <div class="monitor-stats"></div>
            <div class="card"><div class="card-header"><h3>Progress per program</h3></div><div class="card-body monitor-programs"></div></div>
            <div class="card"><div class="card-header"><h3>Alumni</h3></div><div class="card-body">
                <div class="report-filters">
                    <label>Show<select data-status>${options([["", "Everyone"], ["answered", "Answered"], ["missing", "No answer yet"], ["employed", "Employed"], ["unemployed", "Not employed"]])}</select></label>
                    <label>Search<input type="search" data-search class="form-control" placeholder="Name or student number"></label>
                </div>
                <div class="monitor-actions">
                    <button type="button" class="btn btn-primary" data-export="employability"><i class="fa-solid fa-file-pdf"></i> Employability report (PDF)</button>
                    <button type="button" class="btn btn-outline" data-export="alumni"><i class="fa-solid fa-address-book"></i> Alumni information (PDF)</button>
                    <button type="button" class="btn btn-outline" data-export="csv"><i class="fa-solid fa-file-excel"></i> Excel (CSV)</button>
                </div>
                <div class="table-wrapper"><table><thead><tr><th>Name</th><th>Program</th><th>Batch</th><th>Employment</th><th>Answered</th></tr></thead><tbody></tbody></table></div>
                <p class="monitor-note"></p>
            </div></div>`;
        page.prepend(box);

        const form = box.querySelector("form");
        const status = box.querySelector("[data-status]"), search = box.querySelector("[data-search]");
        const filters = () => Object.fromEntries(["unit", "program", "batch", "year", "month", "sex"]
            .map(name => [name, name === "unit" && !head ? unit : form.elements[name].value]));

        function fill(name, label, values) {
            const field = form.elements[name], old = field.value;
            field.innerHTML = `<option value="">${label}</option>${options(values.map(v => [v, v]))}`;
            field.value = values.map(String).includes(old) ? old : "";
        }

        function draw() {
            const chosen = head ? form.elements.unit.value : unit;
            fill("program", "All programs", unique([...units.filter(u => !chosen || u.name === chosen).flatMap(u => u.programs),
                ...data.alumni.filter(a => !chosen || a.delivery_unit === chosen).map(a => a.program)].map(p => p.name || p)));
            fill("batch", "All batches", unique(data.alumni.map(a => String(a.graduation_year))).reverse());
            const list = select(filters()), t = totals(list);
            box.querySelector(".monitor-stats").innerHTML = [[t.alumni, "Verified alumni"], [t.answered, `Answered (${percent(t.answered, t.alumni)})`],
                [percent(t.employed, t.answered), "Employment rate"], [percent(t.related, t.employed), "Job related to degree"]]
                .map(([value, label]) => `<div class="stat-card"><h3>${value}</h3><p>${label}</p></div>`).join("");
            box.querySelector(".monitor-programs").innerHTML = byProgram(list).map(p => `<div class="progress-row">
                <div><strong>${esc(p.program)}</strong><span>${p.answered} of ${p.alumni} answered, ${p.employed} employed</span></div>
                <div class="progress-track"><i style="width:${percent(p.answered, p.alumni)}"></i></div></div>`).join("") || "<p>No verified alumni match these filters.</p>";
            drawList();
        }

        function drawList() {
            const term = search.value.trim().toLowerCase();
            const list = byStatus(select(filters()), status.value)
                .filter(a => !term || `${nameOf(a)} ${a.student_number}`.toLowerCase().includes(term));
            box.querySelector("tbody").innerHTML = list.slice(0, 200).map(a => `<tr>
                <td><strong>${esc(nameOf(a))}</strong><br><small>${esc(a.email)}</small></td><td>${esc(a.program)}</td><td>${esc(a.graduation_year)}</td>
                <td><span class="status-pill" data-status="${!a.report ? "pending" : employed(a) ? "approved" : "rejected"}">${workStatus(a)}</span><br><small>${esc(job(a))}</small></td>
                <td>${date(a.report?.updated_at) || "-"}</td></tr>`).join("") || `<tr><td colspan="5" class="review-empty">No alumni found.</td></tr>`;
            box.querySelector(".monitor-note").textContent = list.length > 200 ? `Showing 200 of ${list.length}. The downloads include everyone.` : "";
        }

        async function refresh() {
            try {
                await load();
                draw();
            } catch (error) {
                console.error(error);
                showNotification("Not Loaded", error.message, "error");
            }
        }

        form.addEventListener("change", draw);
        status.addEventListener("change", drawList);
        search.addEventListener("input", drawList);
        box.querySelector("[data-refresh]").addEventListener("click", refresh);
        box.querySelector(".monitor-actions").addEventListener("click", async event => {
            const button = event.target.closest("[data-export]");
            if (!button) return;
            button.disabled = true;
            try {
                const kind = button.dataset.export, f = filters();
                if (!select(f).length) return showNotification("No Records", "No verified alumni match these filters.", "error");
                if (kind === "employability") await employabilityPdf(f);
                else if (kind === "alumni") await alumniPdf(f, status.value);
                else csv(f, status.value);
            } catch (error) {
                console.error(error);
                showNotification("Report Not Generated", error.message, "error");
            } finally {
                button.disabled = false;
            }
        });
        page.monitor = { refresh, choose: name => { if (head) { form.elements.unit.value = name; draw(); } } };
        refresh();
    }

    const pageId = () => currentUser.role === "head" ? "headEmployability" : "submitEmployability";

    async function staff() {
        const page = document.getElementById(pageId());
        mount(page);
        document.querySelectorAll(`[data-page="${pageId()}"]`).forEach(link => { link.onclick = () => page.monitor?.refresh(); });
        try {
            await load();
            window.populateHeadDashboard?.();
            window.populateMonitoringMatrix?.();
        } catch (error) {
            console.error(error);
        }
    }

    window.AlumniMonitor = Object.freeze({
        staff,
        answered: () => data.reports.size,
        progress: unit => totals(select({ unit, program: "", batch: "", year: "", month: "", sex: "" })),
        open: unit => { showPage("headEmployability"); document.getElementById("headEmployability").monitor?.choose(unit); }
    });
})();

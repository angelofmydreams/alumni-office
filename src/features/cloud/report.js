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
        const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
        const width = 180 / head.reduce((sum, c) => sum + c[1], 0);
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
        line(head.map(c => c[0]), true);
        doc.line(15, y - 4, 195, y - 4);
        body.forEach(row => line(row.cells || row, row.bold));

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

    function summaryPdf(people, subtitle) {
        const rows = byProgram(people);
        const total = { program: "TOTAL", alumni: 0, submitted: 0, employed: 0, government: 0, private: 0 };
        rows.forEach(r => Object.keys(total).slice(1).forEach(k => { total[k] += r[k]; }));
        const cells = r => [r.program, r.alumni, r.submitted, r.employed, r.government, r.private, percent(r.employed, r.submitted)];
        return pdf("ALUMNI EMPLOYABILITY REPORT", subtitle,
            [["Program", 6], ["Alumni", 1.3], ["Submitted", 1.6], ["Employed", 1.6], ["Gov't", 1.1], ["Private", 1.3], ["Rate", 1]],
            [...rows.map(cells), { cells: cells(total), bold: true }]);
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

    async function mount(page) {
        page.querySelector(".employment-report")?.remove();
        const head = currentUser.role === "head";
        const card = Object.assign(document.createElement("form"), { className: "card employment-report" });
        card.innerHTML = `<div class="card-header"><h3>Employability monitoring</h3></div><div class="card-body"><p>Loading...</p></div>`;
        const heading = page.querySelector(".page-heading");
        heading ? heading.after(card) : page.prepend(card);
        const body = card.querySelector(".card-body");
        let people;
        try { people = await load(); } catch (error) { body.textContent = error.message; return; }

        const unique = key => [...new Set(people.map(p => String(p[key])))].sort();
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
            </div><div class="progress-list"></div>
            <div class="report-actions">
                <button type="button" class="btn btn-primary" data-pdf="summary">Download employability report (PDF)</button>
                <button type="button" class="btn btn-outline" data-pdf="information">Download alumni information (PDF)</button>
            </div>`;

        const value = name => card.elements[name]?.value || "";
        const filters = () => ({ unit: head ? value("unit") : currentUser.deliveryUnit, program: value("program"),
            batch: value("batch"), year: value("year"), month: value("month"), status: value("status") });

        const draw = () => {
            const chosen = filtered(people, filters());
            const waiting = chosen.filter(p => !p.report);
            const done = chosen.length - waiting.length;
            body.querySelector(".progress-list").innerHTML = !chosen.length ? "<p>No approved alumni match these filters.</p>"
                : `<p><strong>${done} of ${chosen.length}</strong> alumni have submitted (${percent(done, chosen.length)}).</p>`
                + byProgram(chosen).map(g => `<div class="progress-row"><span>${esc(g.program)}</span>
                    <progress max="${g.alumni}" value="${g.submitted}"></progress><small>${g.submitted}/${g.alumni} submitted, ${g.employed} employed</small></div>`).join("")
                + (waiting.length ? `<details><summary>${waiting.length} not yet submitted</summary>${
                    waiting.map(p => `<div>${esc(fullName(p))} <small>${esc(p.program)}, ${esc(p.contact)}</small></div>`).join("")}</details>` : "");
        };
        card.addEventListener("change", draw);
        card.addEventListener("submit", event => event.preventDefault());
        card.addEventListener("click", async event => {
            const type = event.target.closest("[data-pdf]")?.dataset.pdf;
            if (!type) return;
            const f = filters();
            const chosen = filtered(people, f);
            if (!chosen.length) return showNotification("No Records", "No approved alumni match these filters.", "error");
            const subtitle = [f.unit || "All Delivery Units", f.program, f.batch && `Graduated ${f.batch}`,
                (f.year || f.month !== "") && `Reports of ${f.month === "" ? "" : months[f.month]} ${f.year}`.trim(),
                value("status") && card.elements.status.selectedOptions[0].textContent].filter(Boolean).join(" | ");
            try {
                await (type === "summary" ? summaryPdf : informationPdf)(chosen, subtitle);
            } catch (error) {
                console.error(error);
                showNotification("Report Not Generated", error.message, "error");
            }
        });
        draw();
    }

    function staff() {
        const id = currentUser.role === "head" ? "headEmployability" : "submitEmployability";
        const page = document.getElementById(id);
        mount(page);
        // Reload the numbers each time the page is opened.
        document.querySelectorAll(`.sidebar-link[data-page="${id}"]`).forEach(link => { link.onclick = () => mount(page); });
    }

    window.AlumniReport = Object.freeze({ staff });
})();

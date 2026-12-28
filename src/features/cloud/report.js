/* Employment report by program, on the same letterhead as the survey report. */
(function () {
    const db = window.AlumniCloud;
    const esc = value => AlumniHtml.escape(value);
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const isEmployed = r => /^(yes|true)/i.test(String(r.currentlyEmployed));

    async function collect(year, month, unit, order) {
        const { data, error } = await db.from("employability_reports").select("*");
        if (error) throw error;
        const groups = new Map();
        data.forEach(row => {
            const date = new Date(row.updated_at);
            if (date.getFullYear() !== year || (month !== "" && date.getMonth() !== Number(month))) return;
            if (unit && row.delivery_unit !== unit) return;
            const g = groups.get(row.program) || { program: row.program, total: 0, employed: 0, government: 0, private: 0 };
            const sector = String(row.answers.employmentSector || row.answers.rawEmploymentSector || "");
            g.total += 1;
            if (isEmployed(row.answers)) {
                g.employed += 1;
                if (/gov|public/i.test(sector)) g.government += 1;
                else if (/private/i.test(sector)) g.private += 1;
            }
            groups.set(row.program, g);
        });
        return [...groups.values()].sort(order === "program"
            ? (a, b) => a.program.localeCompare(b.program)
            : (a, b) => b[order] - a[order]);
    }

    async function download(rows, period, unit) {
        const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
        const columns = [["Program", 15], ["Responses", 112], ["Employed", 133], ["Gov't", 153], ["Private", 167], ["Rate", 184]];
        let y = 56;
        const header = () => {
            doc.setFont("helvetica", "bold").setFontSize(9);
            columns.forEach(([label, x]) => doc.text(label, x, y));
            doc.line(15, y + 2, 195, y + 2);
            y += 7;
            doc.setFont("helvetica", "normal");
        };
        doc.setFont("helvetica", "bold").setFontSize(13).text("ALUMNI EMPLOYABILITY REPORT", 105, y, { align: "center" });
        doc.setFont("helvetica", "normal").setFontSize(10);
        doc.text(period, 105, y + 6, { align: "center" });
        doc.text(unit || "All Delivery Units", 105, y + 11, { align: "center" });
        y += 22;
        header();
        const total = { program: "TOTAL", total: 0, employed: 0, government: 0, private: 0 };
        rows.forEach(r => ["total", "employed", "government", "private"].forEach(k => { total[k] += r[k]; }));
        [...rows, total].forEach(r => {
            const name = doc.splitTextToSize(r.program, 92);
            if (y + name.length * 4.5 > 255) { doc.addPage(); y = 56; header(); }
            doc.setFont("helvetica", r === total ? "bold" : "normal");
            doc.text(name, 15, y);
            [r.total, r.employed, r.government, r.private, `${Math.round(r.employed / r.total * 100)}%`]
                .forEach((value, i) => doc.text(String(value), columns[i + 1][1], y));
            y += name.length * 4.5 + 2.5;
        });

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
        const url = URL.createObjectURL(new Blob([await final.save()], { type: "application/pdf" }));
        Object.assign(document.createElement("a"), { href: url, download: `Employability-Report-${period.replace(/ /g, "-")}.pdf` }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function mount(page) {
        page.querySelector(".employment-report")?.remove();
        const head = currentUser.role === "head";
        const thisYear = new Date().getFullYear();
        const options = list => list.map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`).join("");
        const card = Object.assign(document.createElement("form"), { className: "card employment-report" });
        card.innerHTML = `<div class="card-header"><h3>Employment report per program</h3></div><div class="card-body">
            <div class="report-filters">
            <label>Year<select name="year">${options([0, 1, 2, 3, 4].map(n => [thisYear - n, thisYear - n]))}</select></label>
            <label>Month<select name="month"><option value="">Whole year</option>${options(months.map((m, i) => [i, m]))}</select></label>
            ${head ? `<label>Delivery Unit<select name="unit"><option value="">All</option>${options(window.AlumniData.deliveryUnits.map(u => [u.name, u.name]))}</select></label>` : ""}
            <label>Sort by<select name="order">${options([["program", "Program name"], ["employed", "Most employed"], ["total", "Most responses"]])}</select></label>
            </div>
            <button type="submit" class="btn btn-primary">Generate PDF report</button></div>`;
        card.addEventListener("submit", async event => {
            event.preventDefault();
            const value = name => card.elements[name]?.value || "";
            const unit = head ? value("unit") : currentUser.deliveryUnit;
            const period = `${value("month") === "" ? "" : months[value("month")] + " "}${value("year")}`;
            try {
                const rows = await collect(Number(value("year")), value("month"), unit, value("order"));
                if (!rows.length) return showNotification("No Records", `No reports were updated in ${period}.`, "error");
                await download(rows, period, unit);
            } catch (error) {
                console.error(error);
                showNotification("Report Not Generated", error.message, "error");
            }
        });
        const heading = page.querySelector(".page-heading");
        heading ? heading.after(card) : page.prepend(card);
    }

    function staff() {
        const sidebar = document.getElementById(currentUser.role === "head" ? "headSidebar" : "coordinatorSidebar");
        const link = [...sidebar.querySelectorAll("[data-page]")].find(el => /employability/i.test(el.dataset.page));
        const page = link && document.getElementById(link.dataset.page);
        if (page) mount(page);
    }

    window.AlumniReport = Object.freeze({ staff });
})();

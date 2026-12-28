/* Inline document preview and ready-made remarks. */
(function () {
    const reasons = {
        registration: ["Missing proof of graduation", "Unclear or unreadable attachment", "Name does not match school records",
            "Wrong student number", "Wrong program or year graduated", "Wrong Delivery Unit", "Incomplete personal information"],
        document: ["Missing supporting documents", "Wrong file attached", "Unclear or unreadable file",
            "Wrong reporting year", "Incomplete details", "Missing signature"]
    };

    function reasonPicker(textarea, list) {
        const select = document.createElement("select");
        select.className = "form-control reason-picker";
        select.setAttribute("aria-label", "Add a common remark");
        select.add(new Option("Add a common remark...", ""));
        list.forEach(text => select.add(new Option(text, text)));
        select.addEventListener("change", () => {
            if (select.value && !textarea.value.includes(select.value)) {
                textarea.value = [textarea.value.trim(), select.value].filter(Boolean).join("; ");
            }
            select.value = "";
        });
        textarea.before(select);
        return select;
    }

    let objectUrl = "";

    async function preview(documentId) {
        const item = documents.find(d => d.id === documentId);
        const body = document.getElementById("documentModalBody");
        if (!item || !body) return;
        // The old button opens a data: URL in a new tab, which browsers block.
        document.getElementById("viewDocumentBtn")?.classList.add("hidden");
        body.querySelectorAll(".file-preview, .file-description").forEach(el => el.remove());
        const box = document.createElement("div");
        box.className = "file-preview";
        body.prepend(box);
        if (item.status === "Returned") body.prepend(Object.assign(document.createElement("p"), { className: "file-description form-error", textContent: `Returned for compliance: ${item.headReply}` }));
        if (item.description) body.prepend(Object.assign(document.createElement("p"), { className: "file-description", textContent: item.description }));

        const data = item.fileData || item.fileUrl || item.documentUrl || item.url || "";
        if (!data) {
            box.textContent = "No file was saved with this document.";
            return;
        }
        try {
            const blob = await (await fetch(data)).blob();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
            objectUrl = URL.createObjectURL(blob);
            const name = item.fileName || item.documentName || "document";
            // SVG is left out of the frame because it can carry scripts.
            const isImage = blob.type.startsWith("image/");
            const framed = blob.type === "application/pdf" || blob.type === "text/plain";
            if (isImage || framed) {
                const view = document.createElement(isImage ? "img" : "iframe");
                view.src = objectUrl;
                view[isImage ? "alt" : "title"] = name;
                box.append(view);
            } else {
                box.append("This file type cannot be previewed here. Download it to open it.");
            }
            const link = Object.assign(document.createElement("a"), { href: objectUrl, download: name, textContent: `Download ${name}` });
            box.append(link);
        } catch (error) {
            console.error("Preview failed:", error);
            box.textContent = "The file could not be opened.";
        }
    }

    function wrap(name, after) {
        const original = window[name];
        if (typeof original !== "function") return;
        window[name] = function (id, ...rest) {
            original.call(this, id, ...rest);
            after(id);
        };
    }

    document.addEventListener("DOMContentLoaded", () => {
        wrap("openDocumentModal", preview);
        wrap("reviewForwardedDocument", id => {
            preview(id);
            const reply = document.getElementById("headDocumentReply");
            if (reply) reasonPicker(reply, reasons.document);
        });
        const remarks = document.getElementById("reviewRemarks");
        const picker = reasonPicker(remarks, reasons.registration);
        document.getElementById("reviewTable").addEventListener("click", () => { picker.disabled = remarks.readOnly; });
    });
})();

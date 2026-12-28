/* Engagement submissions and documents. The screens keep using their arrays;
   every saveData() sends the changed items to the database. */
(function () {
    const db = window.AlumniCloud;
    const lists = () => ({ submission: submissions, document: documents });
    const sent = new Map(); // "kind:id" -> JSON already in the database
    let live = false, queue = Promise.resolve(), saveLocal = () => {};

    const clean = item => {
        const { fileData, fileUrl, ...rest } = item;
        return rest;
    };

    async function uploadFile(item) {
        if (!String(item.fileData || "").startsWith("data:")) return;
        const { data: auth } = await db.auth.getUser();
        const blob = await (await fetch(item.fileData)).blob();
        const extension = String(item.fileName || item.documentName || "file").split(".").pop().toLowerCase();
        const path = `${auth.user.id}/${item.id}-${Date.now()}.${extension}`;
        const { error } = await db.storage.from("documents").upload(path, blob, { contentType: blob.type });
        if (error && !/exists/i.test(error.message)) throw error;
        item.filePath = path;
        item.fileUrl = item.fileData; // still previewable without reloading
        delete item.fileData;
    }

    async function push() {
        for (const [kind, list] of Object.entries(lists())) {
            for (const item of list) {
                const key = `${kind}:${item.id}`;
                try {
                    await uploadFile(item);
                    const json = JSON.stringify(clean(item));
                    if (sent.get(key) === json) continue;
                    const row = { kind, id: String(item.id), delivery_unit: item.deliveryUnit || "", data: JSON.parse(json), updated_at: new Date().toISOString() };
                    // Insert new items and update known ones, so each access rule applies separately.
                    const result = sent.has(key)
                        ? await db.from("office_records").update(row).eq("kind", kind).eq("id", row.id)
                        : await db.from("office_records").insert(row);
                    if (result.error) throw result.error;
                    sent.set(key, json);
                } catch (error) {
                    console.error("Not saved to the database:", key, error);
                    showNotification("Not Saved Online", `${item.documentName || "A record"}: ${error.message}`, "error");
                }
            }
        }
    }

    function replace(rows) {
        sent.clear();
        Object.entries(lists()).forEach(([kind, list]) => {
            const items = rows.filter(row => row.kind === kind).map(row => {
                sent.set(`${kind}:${row.id}`, JSON.stringify(row.data));
                return { ...row.data };
            });
            list.splice(0, list.length, ...items);
        });
    }

    async function load() {
        await queue;
        const { data, error } = await db.from("office_records").select("*");
        if (error) return showNotification("Records Not Loaded", error.message, "error");
        replace(data);
        await Promise.all(documents.filter(d => d.filePath).map(async d => {
            const link = await db.storage.from("documents").createSignedUrl(d.filePath, 3600);
            if (link.data) d.fileUrl = link.data.signedUrl;
        }));
        saveLocal();
        live = true;
    }

    function clear() {
        live = false;
        replace([]);
        saveLocal();
    }

    document.addEventListener("DOMContentLoaded", () => {
        saveLocal = window.saveData;
        window.saveData = function (...args) {
            const result = saveLocal.apply(this, args);
            if (live) queue = queue.then(push);
            return result;
        };
    });

    window.AlumniRecords = Object.freeze({ load, clear });
})();

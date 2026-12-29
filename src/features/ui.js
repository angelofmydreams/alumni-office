// =============================================
// ALUMNI REGISTRATION PAGE NAVIGATION
// =============================================

document.addEventListener("DOMContentLoaded", () => {

    const openRegistrationBtn =
        document.getElementById("openAlumniRegistration");

    const backToLoginBtn =
        document.getElementById("backToLoginFromRegistration");

    const loginPage =
        document.getElementById("loginPage");

    const registrationPage =
        document.getElementById("alumniRegistrationPage");

    openRegistrationBtn?.addEventListener("click", () => {

        loginPage?.classList.add("hidden");

        registrationPage?.classList.remove("hidden");

        window.scrollTo(0, 0);

    });

    backToLoginBtn?.addEventListener("click", () => {

        registrationPage?.classList.add("hidden");

        loginPage?.classList.remove("hidden");

        window.scrollTo(0, 0);

    });

    // =============================================
    // PENDING PAGE - BACK TO LOGIN
    // =============================================

    document.getElementById("pendingBackToLogin")
        ?.addEventListener("click", () => {

            document.getElementById("alumniPendingPage")
                ?.classList.add("hidden");

            registrationPage?.classList.add("hidden");
            loginPage?.classList.remove("hidden");

            window.scrollTo(0, 0);
        });

});

// =============================================
// AUTOMATIC ALUMNI AGE CALCULATION
// =============================================

document.addEventListener("DOMContentLoaded", () => {

    const birthDateInput = document.getElementById("regBirthDate");
    const ageInput = document.getElementById("regAge");

    if (!birthDateInput || !ageInput) return;

    function updateAlumniAge() {

        if (!birthDateInput.value) {
            ageInput.value = "";
            return;
        }

        const [year, month, day] = birthDateInput.value
            .split("-")
            .map(Number);

        const today = new Date();

        let age = today.getFullYear() - year;

        const birthdayHasNotOccurred =
            today.getMonth() + 1 < month ||
            (
                today.getMonth() + 1 === month &&
                today.getDate() < day
            );

        if (birthdayHasNotOccurred) {
            age--;
        }

        ageInput.value = age >= 0 ? age : "";

    }

    birthDateInput.max = [
        new Date().getFullYear(),
        String(new Date().getMonth() + 1).padStart(2, "0"),
        String(new Date().getDate()).padStart(2, "0")
    ].join("-");

    birthDateInput.addEventListener("change", updateAlumniAge);
    birthDateInput.addEventListener("input", updateAlumniAge);

    updateAlumniAge();

});

// =============================================
// REGISTRATION - PHILIPPINE ADDRESS DROPDOWNS
// =============================================

document.addEventListener("DOMContentLoaded", () => {
    const province = document.getElementById("regProvince");
    const municipality = document.getElementById("regMunicipality");
    const barangay = document.getElementById("regBarangay");

    if (!province || !municipality || !barangay) return;

    const api = window.AlumniAddressApis?.psgc;

    if (!api) {
        console.error("PSGC address API is not loaded.");
        return;
    }

    function resetSelect(select, placeholder) {
        select.replaceChildren(new Option(placeholder, ""));
        select.disabled = true;
    }

    async function fillSelect(select, url, placeholder) {
        resetSelect(select, "Loading...");

        try {
            const items = await api.fetchCollection(url);

            items.sort((a, b) =>
                String(a.name || "").localeCompare(String(b.name || ""))
            );

            resetSelect(select, placeholder);

            items.forEach(item => {
                if (item.code && item.name) {
                    select.add(
                        new Option(
                            String(item.name).toUpperCase(),
                            String(item.code)
                        )
                    );
                }
            });

            select.disabled = false;
        } catch (error) {
            console.error("Registration address loading failed:", error);
            resetSelect(select, "Unable to load. Please try again.");
        }
    }

    async function loadProvinces() {
        await fillSelect(
            province,
            `${api.baseUrl}/provinces`,
            "Select Province"
        );
    }

    province.addEventListener("change", async () => {
        const selectedCode = province.value;

        resetSelect(municipality, "Select City / Municipality");
        resetSelect(barangay, "Select Barangay");

        if (!selectedCode) return;

        await fillSelect(
            municipality,
            `${api.baseUrl}/provinces/${encodeURIComponent(selectedCode)}/cities-municipalities`,
            "Select City / Municipality"
        );
    });

    municipality.addEventListener("change", async () => {
        const selectedCode = municipality.value;

        resetSelect(barangay, "Select Barangay");

        if (!selectedCode) return;

        await fillSelect(
            barangay,
            `${api.baseUrl}/cities-municipalities/${encodeURIComponent(selectedCode)}/barangays`,
            "Select Barangay"
        );
    });

    loadProvinces();
});

// =============================================
// ALUMNI REGISTRATION - DELIVERY UNIT & PROGRAM
// =============================================

document.addEventListener("DOMContentLoaded", () => {

    const deliveryUnitSelect =
        document.getElementById("regDeliveryUnit");

    const programSelect =
        document.getElementById("regProgram");

    if (!deliveryUnitSelect || !programSelect) return;

    // Use the existing system's delivery unit catalog
    const deliveryUnits =
        window.AlumniData?.deliveryUnits || [];

    function resetPrograms() {
        programSelect.innerHTML =
            '<option value="">Select Program</option>';

        programSelect.disabled = true;
    }

    // Populate Delivery Units
    deliveryUnitSelect.innerHTML =
        '<option value="">Select Delivery Unit</option>';

    deliveryUnits.forEach(unit => {

        const option = document.createElement("option");

        option.value = unit.name;
        option.textContent = unit.name;

        deliveryUnitSelect.appendChild(option);

    });

    resetPrograms();

    // Update Programs when Delivery Unit changes
    deliveryUnitSelect.addEventListener("change", () => {

        resetPrograms();

        const selectedUnit = deliveryUnits.find(
            unit => unit.name === deliveryUnitSelect.value
        );

        if (!selectedUnit) return;

        selectedUnit.programs.forEach(program => {

            const option = document.createElement("option");

            option.value = program;
            option.textContent = program;

            programSelect.appendChild(option);

        });

        programSelect.disabled = false;

    });

});

function initializeNavigation() {
    document.addEventListener("click", event => {
        const button = event.target.closest("[data-page]");
        if (!button) return;

        const requestedPage = button.dataset.page;
        if (!requestedPage) return;

        showPage(requestedPage);
    });
}

function showPage(pageId) {
    if (!currentUser) return;

    if (currentUser.role === "coordinator" && isHeadPage(pageId)) {
        pageId = "coordinatorHome";
    }

    if (currentUser.role === "head" && isCoordinatorOnlyPage(pageId)) {
        pageId = "headDashboard";
    }

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(pageId)?.classList.remove("hidden");
    updateSidebarActive(pageId);
    updatePageHeader(pageId);
    refreshPage(pageId);
}

function isHeadPage(pageId) {
    return AlumniPermissions.isHeadPage(pageId);
}

function isCoordinatorOnlyPage(pageId) {
    return AlumniPermissions.isCoordinatorOnlyPage(pageId);
}

function updateSidebarActive(pageId) {
    document.querySelectorAll(".sidebar-link").forEach(link => {
        link.classList.remove("active");
        if (link.dataset.page === pageId) {
            link.classList.add("active");
        }
    });
}

function updatePageHeader(pageId) {
    const pages = {
        headDashboard: { title: "Dashboard", subtitle: "Alumni Affairs Office" },
        monitoringMatrix: { title: "Monitoring Matrix", subtitle: "Annual submission monitoring" },
        headEngagement: { title: "Alumni Engagement", subtitle: "Alumni engagement reports" },
        headEmployability: { title: "Employability", subtitle: "Program and Delivery Unit reports" },
        documentArchive: { title: "Document Archive", subtitle: "Centralized document repository" },
        coordinatorManagement: { title: "Coordinators", subtitle: "Alumni Coordinator accounts" },
        coordinatorHome: { title: "Submission Portal", subtitle: "Annual report submissions" },
        submitEmployability: { title: "Employability Report", subtitle: "Program-level employability submission" },
        submitEngagement: { title: "Alumni Engagement", subtitle: "Program-level engagement submission" },
        submissionHistory: { title: "Submission History", subtitle: "Previously submitted reports" },
        alumniReview: { title: "Alumni Registrations", subtitle: "Review alumni account requests" },
        announcementsPage: { title: "Announcements", subtitle: "Updates for alumni" },
        activityLogs: { title: "Activity Logs", subtitle: "What happened in the system" },
        coordinatorAccounts: { title: "Coordinators", subtitle: "Manage coordinator accounts" },
        manageUnits: { title: "Colleges & Programs", subtitle: "Manage the list of programs" },
        accountSettings: { title: "Account Settings", subtitle: "Manage your username and password" }
    };

    const page = pages[pageId];
    if (!page) return;

    setText("pageTitle", page.title);
    setText("pageSubtitle", page.subtitle);
}

function initializeSidebar() {
    document.getElementById("sidebarToggle")?.addEventListener("click", () => {
        const sidebar = currentUser?.role === "head"
            ? document.getElementById("headSidebar")
            : document.getElementById("coordinatorSidebar");

        sidebar?.classList.toggle("open");
        sidebar?.classList.toggle("collapsed");
    });
}

function initializePasswordToggles() {
    document.addEventListener("click", event => {
        const button = event.target.closest(".password-toggle");
        if (!button) return;

        const input = document.getElementById(button.dataset.passwordTarget);
        if (!input) return;

        const hidden = input.type === "password";
        input.type = hidden ? "text" : "password";

        const icon = button.querySelector("i");
        if (icon) {
            icon.classList.toggle("fa-eye", !hidden);
            icon.classList.toggle("fa-eye-slash", hidden);
        }
    });
}

function updateDeliveryUnitSelectors() {
    const ids = [
        "monitoringDeliveryUnit",
        "engagementUnitFilter",
        "employabilityUnitFilter",
        "archiveUnitFilter",
        "coordinatorDeliveryUnitSelect",
        "coordinatorDeliveryUnit"
    ];

    ids.forEach(id => {
        const select = document.getElementById(id);
        if (!select || select.tagName !== "SELECT") return;

        const firstText = select.options[0]?.textContent || "Select Delivery Unit";
        select.innerHTML = "";

        const first = document.createElement("option");
        first.value = "";
        first.textContent = firstText;
        select.appendChild(first);

        DELIVERY_UNITS.forEach(unit => {
            const option = document.createElement("option");
            option.value = unit.name;
            option.textContent = unit.name;
            select.appendChild(option);
        });
    });
}

function refreshCurrentVisiblePage() {
    AlumniRouter.refreshVisiblePage(refreshPage);
}

function initializeModals() {
    document.getElementById("addCoordinatorBtn")?.addEventListener("click", openCoordinatorModal);
    document.getElementById("closeCoordinatorModal")?.addEventListener("click", closeCoordinatorModal);
    document.getElementById("cancelCoordinatorModal")?.addEventListener("click", closeCoordinatorModal);
    document.getElementById("closeDocumentModal")?.addEventListener("click", closeDocumentModal);
    document.getElementById("closeDocumentModalBtn")?.addEventListener("click", closeDocumentModal);

   document
    .getElementById("openImportDocumentModal")
    ?.addEventListener("click", (event) => {

        console.log(
    "IMPORT CLICK",
    {
        currentUser,
        session: AlumniSession.read()
    }
);

        event.preventDefault();
        event.stopPropagation();

        const modal =
            document.getElementById(
                "importDocumentModal"
            );

        modal?.classList.remove(
            "hidden"
        );

        modal?.classList.add(
            "show",
            "active"
        );

    });


document
    .getElementById("closeImportDocumentModal")
    ?.addEventListener("click", () => {

        const modal =
            document.getElementById(
                "importDocumentModal"
            );

        modal?.classList.remove(
            "show",
            "active"
        );

        modal?.classList.add(
            "hidden"
        );

    });


document
    .getElementById("cancelImportDocument")
    ?.addEventListener("click", () => {

        const modal =
            document.getElementById(
                "importDocumentModal"
            );

        modal?.classList.remove(
            "show",
            "active"
        );

        modal?.classList.add(
            "hidden"
        );

    });

    document
    .getElementById("importDocumentForm")
    ?.addEventListener("submit", event => {

        event.preventDefault();

        const file =
            document.getElementById(
                "importDocumentFile"
            )?.files?.[0];

        const documentType =
            document.getElementById(
                "importDocumentType"
            )?.value || "";

        const documentVisibility =
    document.getElementById(
        "importDocumentVisibility"
    )?.value || "";

        if (!documentType) {
            return showNotification(
                "Document Type Required",
                "Select a document type.",
                "error"
            );
        }

        if (!file) {
            return showNotification(
                "Document Required",
                "Select a file to import.",
                "error"
            );
        }

        const now =
            new Date();

        const documentRecord = {
            id:
                generateId("DOC"),

            documentName:
                document.getElementById("importSubject")?.value.trim() || file.name,

            description:
                document.getElementById("importDescription")?.value.trim().slice(0, 100) || "",

            sentByHead:
                currentUser?.role === "head" && Boolean(document.getElementById("importSendTo")?.value),

            type:
                documentType,

            source:
                "Manual Upload",

            visibility:
    currentUser?.role === "coordinator"
        ? documentVisibility
        : "head-office",

forwardedToHead:
    currentUser?.role === "coordinator" &&
    documentVisibility === "send-to-head",

headViewed:
    currentUser?.role === "head",

            deliveryUnit:
                currentUser?.role === "coordinator"
                    ? currentUser.deliveryUnit
                    :
                    document.getElementById("importSendTo")?.value || "Alumni Affairs Office",

            submittedBy:
                currentUser?.name || "—",

            year:
                now.getFullYear(),

            dateSubmitted:
                now.toISOString(),

            fileName:
                file.name,

            fileType:
                file.type,

            fileSize:
                file.size,

            fileData:
                "",

            status:
                "Submitted"
        };


        documents.push(
            documentRecord
        );


        const reader =
            new FileReader();

        reader.onload = () => {

            documentRecord.fileData =
                reader.result;

            saveData();

            populateDocumentArchive();

        };

        reader.onerror = () => {

            showNotification(
                "File Read Failed",
                "The selected document could not be saved.",
                "error"
            );

        };

        reader.readAsDataURL(
            file
        );


        saveData();


        document
            .getElementById(
                "importDocumentForm"
            )
            ?.reset();


        const modal =
            document.getElementById(
                "importDocumentModal"
            );

        modal?.classList.remove(
            "show",
            "active"
        );

        modal?.classList.add(
            "hidden"
        );


        populateDocumentArchive();


        showNotification(
            "Document Imported",
            "The document has been added to the Document Archive.",
            "success"
        );

    });

    document.getElementById("closeNotification")?.addEventListener("click", hideNotification);
}

function openCoordinatorModal() {
    document.getElementById("coordinatorModal")?.classList.add("show", "active");
}

function closeCoordinatorModal() {
    document.getElementById("coordinatorModal")?.classList.remove("show", "active");
}

function openDocumentModal(documentId) {
    const item = documents.find(doc => doc.id === documentId);
    if (!item) return;

    const body = document.getElementById("documentModalBody");
    if (body) {
        body.innerHTML = `
            <div class="document-details">
                <div class="detail-row">
                    <strong>Document</strong>
                    <span>${escapeHTML(item.documentName)}</span>
                </div>
                <div class="detail-row">
                    <strong>Type</strong>
                    <span>${escapeHTML(item.type)}</span>
                </div>
                <div class="detail-row">
                    <strong>Delivery Unit</strong>
                    <span>${escapeHTML(item.deliveryUnit)}</span>
                </div>
                ${item.program ? `
                    <div class="detail-row">
                        <strong>Program</strong>
                        <span>${escapeHTML(item.program)}</span>
                    </div>
                ` : ""}
                <div class="detail-row">
                    <strong>Year</strong>
                    <span>${escapeHTML(item.year)}</span>
                </div>
            </div>
        `;
    }

    document.getElementById("documentModal")?.classList.add("show", "active");
}

function showNotification(title, message, type = "success") {
    const notification = document.getElementById("notification");
    if (!notification) return;

    setText("notificationTitle", title);
    setText("notificationMessage", message);

    notification.classList.remove(
        "hidden",
        "success",
        "error"
    );

    notification.classList.add(type);

    if (notificationTimer) {
        clearTimeout(notificationTimer);
    }

    notificationTimer = setTimeout(
        hideNotification,
        5000
    );
}

function hideNotification() {
    document.getElementById("notification")?.classList.add("hidden");
}

/* =========================================================
   DATA CATALOGS
========================================================= */

const DELIVERY_UNITS = AlumniData.deliveryUnits;

const DEFAULT_ACCOUNTS = []; // staff accounts live in Supabase


/* =========================================================
   DOM READY
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    loadData();
    syncApplicationState();

    initializeLogin();
    initializeLoginPasswordToggle();
    initializeNavigation();
    initializeLogout();
    initializeSidebar();
    initializeForms();
    initializeEngagement();
    initializeEmployability();
    initializePasswordToggles();
    initializeModals();
    initializeFilters();
    initializeResetButtons();
   initializeOfficeSurveyResultActions();
initializeOfficeSurveyFilters();
initializeOfficeSurveyMonthlyReport();
    updateDeliveryUnitSelectors();
    populateFilterYears();
    showLoginPage();
});

/* =========================================================
   LOGIN PASSWORD TOGGLE
========================================================= */

function initializeLoginPasswordToggle() {
    const loginPassword = document.getElementById("loginPassword");
    const toggleLoginPassword = document.getElementById("toggleLoginPassword");

    if (!loginPassword || !toggleLoginPassword) return;

    toggleLoginPassword.addEventListener("click", () => {
        const hidden = loginPassword.type === "password";
        loginPassword.type = hidden ? "text" : "password";

        const icon = toggleLoginPassword.querySelector("i");
        if (icon) {
            icon.classList.toggle("fa-eye", !hidden);
            icon.classList.toggle("fa-eye-slash", hidden);
        }
    });
}

/* =========================================================
   LOGIN
========================================================= */

function initializeLogin() {
    const form = document.getElementById("loginForm");
    if (!form) return;

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const username = document.getElementById("loginUsername")?.value.trim().toLowerCase() || "";
        const password = document.getElementById("loginPassword")?.value || "";
        const error = document.getElementById("loginError");

        if (await AlumniAccounts.login(username, password)) {
            error?.classList.add("hidden");
        } else if (error) {
            error.textContent = "Invalid email or password.";
            error.classList.remove("hidden");
        }
    });
}

/* =========================================================
   SESSION
========================================================= */

function restoreSession() {
    return false; // AlumniAccounts restores the Supabase session
    const data = AlumniSession.read();
    if (!data) return false;

    try {
       const sessionUser = data;
       
       const account = accounts.find(item => {
            if (sessionUser.id && item.id) return item.id === sessionUser.id;
            return item.username === sessionUser.username;
        });

        if (!account) {
            AlumniSession.clear();
            return false;
        }

        currentUser = { ...account };
        syncApplicationState();
        showApplication();
        configureUserInterface();
        return true;
    } catch (error) {
        AlumniSession.clear();
        return false;
    }
}

/* =========================================================
   VISIBILITY
========================================================= */

function showLoginPage() {
    document.getElementById("loginPage")?.classList.remove("hidden");
    document.getElementById("app")?.classList.add("hidden");
    restoreSession();
}

function showApplication() {
    document.getElementById("loginPage")?.classList.add("hidden");
    document.getElementById("app")?.classList.remove("hidden");
}

/* =========================================================
   USER INTERFACE
========================================================= */

function configureUserInterface() {
    if (!currentUser) return;

    setText("loggedInUser", currentUser.name);
    setText("userAvatar", getInitials(currentUser.name));

    const headSidebar =
        document.getElementById(
            "headSidebar"
        );

    const coordinatorSidebar =
    document.getElementById(
        "coordinatorSidebar"
    );

/* DEFAULT: CLOSED ANG SIDEBAR PAG LOGIN */
headSidebar?.classList.add("sidebar-collapsed");
coordinatorSidebar?.classList.add("sidebar-collapsed");

if (
    currentUser.role === "head"
) {

        headSidebar?.classList.remove(
            "hidden"
        );

        coordinatorSidebar?.classList.add(
            "hidden"
        );

        setText(
            "loggedInRole",
            "Head - Alumni Affairs Office"
        );

        showPage(
            "headDashboard"
        );

        return;

    }

    if (
        currentUser.role ===
        "coordinator"
    ) {

        headSidebar?.classList.add(
            "hidden"
        );

        coordinatorSidebar?.classList.remove(
            "hidden"
        );

        setText(
            "loggedInRole",
            "Alumni Coordinator"
        );

        updateCoordinatorUnitDisplays();

        populateEmployabilityPrograms();
        populateEngagementPrograms();

        showPage(
            "coordinatorHome"
        );

    }

}

/* =========================================================
   COORDINATOR DELIVERY UNIT DISPLAY
========================================================= */

/* =========================================================
   LOGOUT
========================================================= */

function initializeLogout() {

    document
        .getElementById(
            "logoutBtn"
        )
        ?.addEventListener(
            "click",
            () => {

                currentUser =
                    null;

                AlumniSession.clear();
                syncApplicationState();

                document
                    .getElementById(
                        "loginForm"
                    )
                    ?.reset();

                document
    .getElementById(
        "loginError"
    )
    ?.classList.add(
        "hidden"
    );

document
    .getElementById(
        "loginAccountDetected"
    )
    ?.classList.add(
        "hidden"
    );

setText(
    "loginAccountDetectedText",
    "Account detected"
);

showLoginPage();
            }
        );

}


/* =========================================================
   SIDEBAR
========================================================= */

function initializeSidebar() {
    const toggle = document.getElementById("sidebarToggle");

    if (!toggle) return;

    const getActiveSidebar = () => {
        const headSidebar = document.getElementById("headSidebar");
        const coordinatorSidebar = document.getElementById("coordinatorSidebar");

        if (headSidebar && !headSidebar.classList.contains("hidden")) {
            return headSidebar;
        }

        if (
            coordinatorSidebar &&
            !coordinatorSidebar.classList.contains("hidden")
        ) {
            return coordinatorSidebar;
        }

        return null;
    };
    
    toggle.addEventListener("click", () => {
    const sidebar = getActiveSidebar();

    if (!sidebar) return;

    sidebar.classList.toggle("sidebar-collapsed");
});

/* AUTO-CLOSE SIDEBAR AFTER CLICKING A MENU TAB */
document.querySelectorAll(".sidebar .sidebar-link").forEach(link => {
    link.addEventListener("click", () => {
        const sidebar = getActiveSidebar();

        if (!sidebar) return;

        sidebar.classList.add("sidebar-collapsed");
    });
});
   
}

/* =========================================================
   NAVIGATION
========================================================= */

/* =========================================================
   FORMS
========================================================= */

function getDeliveryUnit(name) {

    return DELIVERY_UNITS.find(
        unit =>
            unit.name === name
    ) || null;

}

/* =========================================================
   EMPLOYABILITY PROGRAM PROGRESS
========================================================= */

function getEmployabilityProgramProgress(
    deliveryUnitName,
    year
) {

    const unit =
        getDeliveryUnit(
            deliveryUnitName
        );

    if (!unit) {

        return {
            totalPrograms: 0,
            submittedPrograms: [],
            pendingPrograms: [],
            submittedCount: 0,
            isComplete: false
        };

    }

    let employabilityRecords =
        submissions.filter(
            item =>
                item.type ===
                "Employability" &&

                item.deliveryUnit ===
                deliveryUnitName
        );

    if (year) {

        employabilityRecords =
            employabilityRecords.filter(
                item =>
                    String(item.year) ===
                    String(year)
            );

    }

    const submittedProgramSet =
        new Set(
            employabilityRecords
                .map(
                    item =>
                        item.program
                )
                .filter(Boolean)
        );

    const submittedPrograms =
        unit.programs.filter(
            program =>
                submittedProgramSet.has(
                    program
                )
        );

    const pendingPrograms =
        unit.programs.filter(
            program =>
                !submittedProgramSet.has(
                    program
                )
        );

    return {

        totalPrograms:
            unit.programs.length,

        submittedPrograms,

        pendingPrograms,

        submittedCount:
            submittedPrograms.length,

        isComplete:
            unit.programs.length > 0 &&
            submittedPrograms.length ===
            unit.programs.length

    };

}

/* =========================================================
   MONITORING MATRIX
========================================================= */

function populateMonitoringMatrix() {

    const tbody =
        document.getElementById(
            "monitoringMatrixTable"
        );

    if (!tbody)
        return;

    const selectedYear =
        document.getElementById(
            "monitoringYear"
        )?.value || "";

    const selectedUnit =
        document.getElementById(
            "monitoringDeliveryUnit"
        )?.value || "";

    tbody.innerHTML =
        "";

    DELIVERY_UNITS
        .filter(
            unit =>
                !selectedUnit ||
                unit.name ===
                selectedUnit
        )
        .forEach(
            unit => {

                /* =========================================
                                   EMPLOYABILITY PROGRESS
                                ========================================= */

                const employabilityProgress =
                    getEmployabilityProgramProgress(
                        unit.name,
                        selectedYear
                    );

                let employabilityStatus =
                    "Pending";

                let employabilityClass =
                    "status-pending";

                if (
                    employabilityProgress
                        .isComplete
                ) {

                    employabilityStatus =
                        "Submitted";

                    employabilityClass =
                        "status-submitted";

                }

                else if (
                    employabilityProgress
                        .submittedCount > 0
                ) {

                    employabilityStatus =
                        "In Progress";

                    employabilityClass =
                        "status-partial";

                }

                /* =========================================
                                   ALUMNI ENGAGEMENT
                                ========================================= */

                let engagementRecords =
                    submissions.filter(
                        item =>
                            item.type ===
                            "Alumni Engagement" &&

                            item.deliveryUnit ===
                            unit.name
                    );

                if (selectedYear) {

                    engagementRecords =
                        engagementRecords.filter(
                            item =>
                                String(item.year) ===
                                String(selectedYear)
                        );

                }

                const engagementSubmitted =
                    engagementRecords.length > 0;

                /* =========================================
                                   OVERALL STATUS
                                ========================================= */

                let overallStatus =
                    "Pending";

                let overallClass =
                    "status-pending";

                if (
                    employabilityProgress
                        .isComplete &&

                    engagementSubmitted
                ) {

                    overallStatus =
                        "Complete";

                    overallClass =
                        "status-submitted";

                }

                else if (
                    employabilityProgress
                        .submittedCount > 0 ||

                    engagementSubmitted
                ) {

                    overallStatus =
                        "Partial";

                    overallClass =
                        "status-partial";

                }

                /* =========================================
                                   TABLE ROW
                                ========================================= */

                tbody.innerHTML += `

<tr>

<!-- DELIVERY UNIT -->

<td>

<strong>
                                ${escapeHTML(
                    unit.name
                )}
                            </strong>

${selectedYear
                        ? `
                                        <br>
                                        <small>
                                            Reporting Year:
                                            ${escapeHTML(
                            selectedYear
                        )}
                                        </small>
                                      `
                        : ""
                    }

</td>

<!-- EMPLOYABILITY -->

<td>

<div class="monitoring-status-cell">

<span
                                    class="
                                        status-badge
                                        ${employabilityClass}
                                    "
                                >
                                    ${employabilityStatus}
                                </span>

<small class="program-progress-text">

${employabilityProgress
                        .submittedCount
                    }

/

${employabilityProgress
                        .totalPrograms
                    }

programs submitted

</small>

<button
                                    type="button"
                                    class="
                                        btn
                                        btn-outline
                                        btn-sm
                                        employability-progress-btn
                                    "
                                    data-unit="${escapeHTML(
                        unit.name
                    )}"
                                    data-year="${escapeHTML(
                        selectedYear
                    )}"
                                >

<i class="fa-solid fa-list-check"></i>

View Programs

</button>

</div>

</td>

<!-- ALUMNI ENGAGEMENT -->

<td>

<span
                                class="
                                    status-badge
                                    ${engagementSubmitted
                        ? "status-submitted"
                        : "status-pending"
                    }
                                "
                            >

${engagementSubmitted
                        ? "Submitted"
                        : "Pending"
                    }

</span>

</td>

<!-- OVERALL STATUS -->

<td>

<span
                                class="
                                    status-badge
                                    ${overallClass}
                                "
                            >
                                ${overallStatus}
                            </span>

</td>

</tr>

`;

            }
        );

    /* =====================================================
           VIEW PROGRAM BUTTON EVENTS
        ===================================================== */

    tbody
        .querySelectorAll(
            ".employability-progress-btn"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () => {

                        openEmployabilityProgressModal(
                            button.dataset.unit,
                            button.dataset.year
                        );

                    }
                );

            }
        );

}

/* =========================================================
   EMPLOYABILITY PROGRAM PROGRESS MODAL
========================================================= */

function openEmployabilityProgressModal(
    deliveryUnit,
    year
) {

    const unit =
        getDeliveryUnit(
            deliveryUnit
        );

    if (!unit)
        return;

    const progress =
        getEmployabilityProgramProgress(
            deliveryUnit,
            year
        );

    const modal =
        document.getElementById(
            "documentModal"
        );

    const body =
        document.getElementById(
            "documentModalBody"
        );

    if (
        !modal ||
        !body
    ) {

        return;

    }

    let programRows =
        "";

    unit.programs.forEach(
        program => {

            const isSubmitted =
                progress
                    .submittedPrograms
                    .includes(
                        program
                    );

            let programRecord =
                null;

            if (isSubmitted) {

                programRecord =
                    submissions.find(
                        item =>

                            item.type ===
                            "Employability" &&

                            item.deliveryUnit ===
                            deliveryUnit &&

                            item.program ===
                            program &&

                            (
                                !year ||

                                String(item.year) ===
                                String(year)
                            )
                    );

            }

            programRows += `

<div class="program-progress-item">

<div
                        class="
                            program-progress-icon
                            ${isSubmitted
                    ? "completed"
                    : "pending"
                }
                        "
                    >

<i
                            class="
                                fa-solid
                                ${isSubmitted
                    ? "fa-circle-check"
                    : "fa-clock"
                }
                            "
                        ></i>

</div>

<div class="program-progress-info">

<strong>

${escapeHTML(
                    program
                )}

</strong>

${isSubmitted

                    ? `

<span
                                        class="
                                            status-badge
                                            status-submitted
                                        "
                                    >
                                        Submitted
                                    </span>

${programRecord
                        ? `

<small>

Graduates:
                                                    ${numberOrZero(
                            programRecord.numberGraduates
                        )}

·

Employed:
                                                    ${numberOrZero(
                            programRecord.employed
                        )}

·

Rate:
                                                    ${Number(
                            programRecord.employabilityRate || 0
                        ).toFixed(2)}%

</small>

`
                        : ""
                    }

`

                    : `

<span
                                        class="
                                            status-badge
                                            status-pending
                                        "
                                    >
                                        Pending
                                    </span>

`
                }

</div>

</div>

`;

        }
    );

    body.innerHTML = `

<div class="employability-progress-modal">

<div class="progress-modal-header">

<span class="section-label">
                    EMPLOYABILITY MONITORING
                </span>

<h3>

${escapeHTML(
        deliveryUnit
    )}

</h3>

${year
            ? `
                            <p>
                                Reporting Year:
                                <strong>
                                    ${escapeHTML(
                year
            )}
                                </strong>
                            </p>
                          `
            : `
                            <p>
                                All Reporting Years
                            </p>
                          `
        }

</div>

<div class="progress-summary">

<strong>

${progress.submittedCount
        }

/

${progress.totalPrograms
        }

</strong>

<span>
                    Programs Submitted
                </span>

</div>

<div class="program-progress-list">

${programRows}

</div>

</div>

`;

    const viewDocumentBtn =
        document.getElementById(
            "viewDocumentBtn"
        );

    if (viewDocumentBtn) {

        viewDocumentBtn.style.display =
            "none";

    }

    modal.classList.add(
        "show",
        "active"
    );

}
function populateForwardedDocuments() {

    const section =
        document.getElementById(
            "headForwardedDocumentsSection"
        );

    const tbody =
        document.getElementById(
            "forwardedDocumentsTable"
        );

    const count =
        document.getElementById(
            "forwardedDocumentCount"
        );


    if (
        !section ||
        !tbody
    ) {
        return;
    }


    /* Coordinator should never see this section */
    if (
        currentUser?.role !== "head"
    ) {

        section.classList.add(
            "hidden"
        );

        return;
    }


    /* Get documents waiting for Head review */
    const forwardedDocuments =
        documents.filter(
            item =>
                item.forwardedToHead === true &&
                item.headViewed !== true
        );


    /* No incoming documents */
    if (
        forwardedDocuments.length === 0
    ) {

        section.classList.add(
            "hidden"
        );

        tbody.innerHTML = "";

        if (count) {
            count.textContent =
                "0 New";
        }

        return;
    }


    /* Show incoming section */
    section.classList.remove(
        "hidden"
    );


    if (count) {

        count.textContent =
            `${forwardedDocuments.length} New`;

    }


    tbody.innerHTML = "";


    forwardedDocuments.forEach(
        item => {

            tbody.innerHTML += `
                <tr>

                    <td>
                        ${escapeHTML(
                            item.documentName || "—"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            item.type || "—"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            item.deliveryUnit || "—"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            item.submittedBy || "—"
                        )}
                    </td>

                    <td>
                        ${formatDate(
                            item.dateSubmitted
                        )}
                    </td>

                    <td>

                        <button
                            type="button"
                            class="btn btn-primary btn-sm"
                            onclick="reviewForwardedDocument('${item.id}')"
                        >
                            <i class="fa-solid fa-eye"></i>
                            Review
                        </button>

                    </td>

                </tr>
            `;

        }
    );

}
function reviewForwardedDocument(documentId) {

    const documentRecord =
        documents.find(
            item =>
                item.id === documentId
        );

    if (!documentRecord) {

        showNotification(
            "Document Not Found",
            "The forwarded document could not be found.",
            "error"
        );

        return;
    }


    if (
        currentUser?.role !== "head"
    ) {
        return;
    }


    const modal =
        document.getElementById(
            "documentModal"
        );

    const body =
        document.getElementById(
            "documentModalBody"
        );

    const viewButton =
        document.getElementById(
            "viewDocumentBtn"
        );


    if (
        !modal ||
        !body
    ) {
        return;
    }


    body.innerHTML = `
        <div class="document-info-details">

            <p>
                <strong>Document</strong>
                ${escapeHTML(
                    documentRecord.documentName || "—"
                )}
            </p>

            <p>
                <strong>Document Type</strong>
                ${escapeHTML(
                    documentRecord.type || "—"
                )}
            </p>

            <p>
                <strong>Forwarded By</strong>
                ${escapeHTML(
                    documentRecord.submittedBy || "—"
                )}
            </p>

            <p>
                <strong>Delivery Unit</strong>
                ${escapeHTML(
                    documentRecord.deliveryUnit || "—"
                )}
            </p>

           <p>
    <strong>Date & Time Forwarded</strong>
    ${
        new Date(
            documentRecord.dateSubmitted
        ).toLocaleString(
            "en-PH",
            {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true
            }
        )
    }
</p>

        </div>


        <div class="form-group">
            <label for="headDocumentReply">
                Reply / Remarks
            </label>

            <textarea
                id="headDocumentReply"
                class="form-control"
                rows="4"
                placeholder="Enter an optional reply or remarks for the coordinator..."
            ></textarea>
        </div>


        <div
            style="
                display:flex;
                justify-content:flex-end;
                gap:10px;
                margin-top:20px;
            "
        >

            <button
                type="button"
                class="btn btn-primary"
                onclick="acceptForwardedDocument('${documentRecord.id}')"
            >
                <i class="fa-solid fa-check"></i>
                Accept Document
            </button>

        </div>
    `;


    /* =========================================
       VIEW ACTUAL DOCUMENT
    ========================================= */

    if (viewButton) {

        viewButton.classList.remove(
            "hidden"
        );

        viewButton.style.display =
            "";

        viewButton.textContent =
            "View Document";

        viewButton.onclick = () => {

            const documentUrl =
                documentRecord.fileData ||
                documentRecord.fileUrl ||
                documentRecord.documentUrl ||
                documentRecord.url ||
                "";

            if (!documentUrl) {

                showNotification(
                    "Document File Missing",
                    "No file is available for this document.",
                    "error"
                );

                return;
            }

            window.open(
                documentUrl,
                "_blank"
            );

        };

    }


    modal.classList.remove(
        "hidden"
    );

    modal.classList.add(
        "show",
        "active"
    );

}

function acceptForwardedDocument(documentId) {

    const documentRecord =
        documents.find(
            item =>
                item.id === documentId
        );

    if (!documentRecord) {

        showNotification(
            "Document Not Found",
            "The forwarded document could not be found.",
            "error"
        );

        return;
    }


    if (
        currentUser?.role !== "head"
    ) {
        return;
    }


    /* Get Head's reply / remarks */
    const reply =
        document.getElementById(
            "headDocumentReply"
        )?.value.trim() || "";


    /* Mark document as officially accepted */
    documentRecord.headViewed = true;

    documentRecord.status =
        "Accepted";

    documentRecord.headReply =
        reply;

    documentRecord.reviewedBy =
        currentUser?.name ||
        "Head - Alumni Affairs Office";

    documentRecord.reviewedAt =
        new Date().toISOString();


    /* Save changes */
    saveData();


    /* Close review modal */
    const modal =
        document.getElementById(
            "documentModal"
        );

    modal?.classList.remove(
        "show",
        "active"
    );

    modal?.classList.add(
        "hidden"
    );


    /* Refresh Incoming + Archive */
    populateForwardedDocuments();

    populateDocumentArchive();


    showNotification(
        "Document Accepted",
        "The forwarded document has been accepted and added to the Document Archive.",
        "success"
    );

}
/* =========================================================
   DOCUMENT ARCHIVE
========================================================= */

function populateDocumentArchive() {

    populateForwardedDocuments();

    const tbody =
        document.getElementById(
            "documentArchiveTable"
        );

    if (!tbody)
        return;

    let records =
        [...documents];

        if (
    currentUser?.role === "coordinator"
) {

    records =
        records.filter(
            item =>
                (item.deliveryUnit === currentUser.deliveryUnit ||
                (item.sentByHead && item.deliveryUnit === "All Delivery Units"))
        );

}

    const search =
        document.getElementById(
            "archiveSearch"
        )?.value
            ?.toLowerCase()
            .trim() || "";

    const year =
        document.getElementById(
            "archiveYearFilter"
        )?.value;

    const type =
        document.getElementById(
            "archiveTypeFilter"
        )?.value;

    const unit =
        document.getElementById(
            "archiveUnitFilter"
        )?.value;

    if (search) {

        records =
            records.filter(
                item =>
                    [
                        item.documentName,
                        item.type,
                        item.deliveryUnit,
                        item.program,
                        item.submittedBy
                    ]
                        .join(" ")
                        .toLowerCase()
                        .includes(search)
            );

    }

    if (year) {

        records =
            records.filter(
                item =>
                    String(item.year) ===
                    String(year)
            );

    }

    if (type) {

        records =
            records.filter(
                item =>
                    item.type === type
            );

    }

    if (unit) {

        records =
            records.filter(
                item =>
                    item.deliveryUnit ===
                    unit
            );

    }

    tbody.innerHTML =
        "";

    if (
        records.length === 0
    ) {

        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="empty-state">
                    No documents found.
                </td>
            </tr>
        `;

        return;

    }

    records.forEach(
        item => {

            tbody.innerHTML += `
                <tr>

<td>
                        ${escapeHTML(item.documentName)}
                    </td>

<td>
                        ${escapeHTML(item.type)}
                    </td>

<td>
                        ${escapeHTML(item.deliveryUnit)}
                    </td>

<td>
    ${escapeHTML(item.submittedBy)}
</td>

<td>
    ${
        item.forwardedToHead
            ? `
                <span class="status-badge">
                    Forwarded by Coordinator
                </span>

                ${
                    !item.headViewed
                        ? `
                            <span class="status-badge new-document-badge">
                                NEW
                            </span>
                        `
                        : ""
                }
            `
            : `
                <span class="status-badge">
                    ${
                        item.source === "Manual Upload"
                            ? "Manual Upload"
                            : escapeHTML(
                                item.source || "System"
                            )
                    }
                </span>
            `
    }
</td>

<td>
    ${escapeHTML(item.year)}
</td>

<td>
                        ${formatDate(item.dateSubmitted)}
                    </td>

<td>
                        Submitted
                    </td>

<td>
                        <button
                            type="button"
                            class="btn btn-outline btn-sm"
                            onclick="openDocumentModal('${item.id}')"
                        >
                            View
                        </button>
                    </td>

</tr>
            `;

        }
    );

}

function openDocumentModal(
    documentId
) {

    const documentRecord =
        documents.find(
            item =>
                item.id ===
                documentId
        );

    if (!documentRecord) {

        showNotification(
            "Document Not Found",
            "The selected document could not be found.",
            "error"
        );

        return;
    }


    const modal =
        document.getElementById(
            "documentModal"
        );

    const body =
        document.getElementById(
            "documentModalBody"
        );

    const viewButton =
        document.getElementById(
            "viewDocumentBtn"
        );


    if (
        !modal ||
        !body
    ) {
        return;
    }


    body.innerHTML = `
        <div class="document-info-details">

            <p>
                <strong>Document</strong>
                ${escapeHTML(
                    documentRecord.documentName || "—"
                )}
            </p>

            <p>
                <strong>Type</strong>
                ${escapeHTML(
                    documentRecord.type || "—"
                )}
            </p>

            <p>
                <strong>Delivery Unit</strong>
                ${escapeHTML(
                    documentRecord.deliveryUnit || "—"
                )}
            </p>

            <p>
                <strong>Program</strong>
                ${escapeHTML(
                    documentRecord.program || "—"
                )}
            </p>

            <p>
                <strong>Year</strong>
                ${escapeHTML(
                    documentRecord.year || "—"
                )}
            </p>

        </div>
    `;


    if (viewButton) {

        viewButton.classList.remove(
            "hidden"
        );

        viewButton.style.display =
            "";

        viewButton.onclick = () => {

          const documentUrl =
    documentRecord.fileData ||
    documentRecord.fileUrl ||
    documentRecord.documentUrl ||
    documentRecord.url ||
    "";

            if (!documentUrl) {

                showNotification(
                    "Document File Missing",
                    "No file link is available for this document.",
                    "error"
                );

                return;
            }


            window.open(
                documentUrl,
                "_blank"
            );

        };

    }


    modal.classList.add(
        "show",
        "active"
    );

}

/* =========================================================
   COORDINATOR MANAGEMENT
========================================================= */

function populateCoordinatorManagement() {

    const tbody =
        document.getElementById(
            "coordinatorTable"
        );

    if (!tbody)
        return;

    const coordinators =
        accounts.filter(
            item =>
                item.role ===
                "coordinator"
        );

    tbody.innerHTML =
        "";

    coordinators.forEach(
        item => {

            tbody.innerHTML += `
                <tr>

<td>
                        ${escapeHTML(item.name)}
                    </td>

<td>
                        ${escapeHTML(item.username)}
                    </td>

<td>
                        ${escapeHTML(item.deliveryUnit)}
                    </td>

<td>
                        Active
                    </td>

<td>
                        —
                    </td>

</tr>
            `;

        }
    );

}

/* =========================================================
   CREATE COORDINATOR
========================================================= */

function handleCoordinatorCreation(
    event
) {

    event.preventDefault();

    if (
        !currentUser ||
        currentUser.role !==
        "head"
    ) {

        return;

    }

    const name =
        document.getElementById(
            "coordinatorName"
        )?.value.trim() || "";

    const username =
        document.getElementById(
            "coordinatorUsername"
        )?.value.trim() || "";

    const password =
        document.getElementById(
            "coordinatorPassword"
        )?.value || "";

    const deliveryUnit =
        document.getElementById(
            "coordinatorDeliveryUnitSelect"
        )?.value ||
        document.getElementById(
            "coordinatorDeliveryUnit"
        )?.value ||
        "";

    if (
        !name ||
        !username ||
        !password ||
        !deliveryUnit
    ) {

        return showNotification(
            "Incomplete",
            "Complete all Coordinator account fields.",
            "error"
        );

    }

    const usernameExists =
        accounts.some(
            item =>
                item.username.toLowerCase() ===
                username.toLowerCase()
        );

    if (usernameExists) {

        return showNotification(
            "Username Exists",
            "That username is already being used.",
            "error"
        );

    }

    accounts.push({

        id:
            generateId("ACC"),

        name,

        username,

        password,

        role:
            "coordinator",

        deliveryUnit

    });

    saveData();

    event.target.reset();

    closeCoordinatorModal();

    updateDeliveryUnitSelectors();

    populateCoordinatorManagement();

    showNotification(
        "Coordinator Created",
        "Coordinator account created successfully.",
        "success"
    );

}

/* =========================================================
   ACCOUNT SETTINGS
========================================================= */

function populateAccountSettings() {

    if (!currentUser)
        return;

    setText(
        "accountSettingsAvatar",
        getInitials(
            currentUser.name
        )
    );

    setText(
        "accountSettingsName",
        currentUser.name
    );

    setText(
        "accountSettingsRole",
        currentUser.role === "head"
            ? "Head - Alumni Affairs Office"
            : "Alumni Coordinator"
    );

    setInputValue(
        "accountName",
        currentUser.name
    );

    setInputValue(
        "accountRole",
        currentUser.role === "head"
            ? "Head - Alumni Affairs Office"
            : "Alumni Coordinator"
    );

    setInputValue(
        "accountDeliveryUnit",
        currentUser.deliveryUnit ||
        "Alumni Affairs Office"
    );

    setInputValue(
        "accountUsername",
        currentUser.username
    );

    setInputValue(
        "accountCurrentPassword",
        ""
    );

    setInputValue(
        "accountNewPassword",
        ""
    );

    setInputValue(
        "accountConfirmPassword",
        ""
    );

}

function handleAccountSettingsSubmission(event) {
    event.preventDefault();
    return AlumniAccounts.changePassword();

    event.preventDefault();

    if (!currentUser)
        return;

    const username =
        document.getElementById(
            "accountUsername"
        )?.value.trim() || "";

    const currentPassword =
        document.getElementById(
            "accountCurrentPassword"
        )?.value || "";

    const newPassword =
        document.getElementById(
            "accountNewPassword"
        )?.value || "";

    const confirmPassword =
        document.getElementById(
            "accountConfirmPassword"
        )?.value || "";

    if (
        username.length < 3
    ) {

        return showNotification(
            "Invalid Username",
            "Username must contain at least 3 characters.",
            "error"
        );

    }

    const duplicateUsername =
        accounts.some(
            item =>
                item.id !==
                currentUser.id &&

                item.username.toLowerCase() ===
                username.toLowerCase()
        );

    if (duplicateUsername) {

        return showNotification(
            "Username Exists",
            "That username is already being used.",
            "error"
        );

    }

    let updatedPassword =
        currentUser.password;

    const changingPassword =
        currentPassword ||
        newPassword ||
        confirmPassword;

    if (changingPassword) {

        if (
            currentPassword !==
            currentUser.password
        ) {

            return showNotification(
                "Incorrect Password",
                "Current password is incorrect.",
                "error"
            );

        }

        if (
            newPassword.length < 6
        ) {

            return showNotification(
                "Invalid Password",
                "New password must contain at least 6 characters.",
                "error"
            );

        }

        if (
            newPassword !==
            confirmPassword
        ) {

            return showNotification(
                "Password Mismatch",
                "New password and confirmation do not match.",
                "error"
            );

        }

        updatedPassword =
            newPassword;

    }

    const index =
        accounts.findIndex(
            item =>
                item.id ===
                currentUser.id
        );

    if (index === -1)
        return;

    accounts[index] = {

        ...accounts[index],

        username,

        password:
            updatedPassword

    };

    currentUser = {
        ...accounts[index]
    };

    saveData();

    AlumniSession.write(currentUser);

    setText(
        "loggedInUser",
        currentUser.name
    );

    populateAccountSettings();

    showNotification(
        "Account Updated",
        "Your username/password settings were saved successfully.",
        "success"
    );

}

/* =========================================================
   PASSWORD TOGGLES
========================================================= */

/* =========================================================
   MODALS
========================================================= */

/* =========================================================
   END OF SCRIPT
========================================================= */

/* =========================================================
   INDIVIDUAL ALUMNI EMPLOYABILITY ENHANCEMENT
   This section extends the existing system without removing
   the original modules.
========================================================= */

let alumniEmployabilityRecords = [];
let editingAlumniEmployabilityId = null;

/* =========================================================
   LOCAL STORAGE - EXTENDED
========================================================= */

function loadDataLegacy() {

    try {

        accounts =
            AlumniStorage.read(
                AlumniStorage.keys.accounts,
                []
            ) || [];

        submissions =
            AlumniStorage.read(
                AlumniStorage.keys.submissions,
                []
            ) || [];

        documents =
            AlumniStorage.read(
                AlumniStorage.keys.documents,
                []
            ) || [];

        alumniEmployabilityRecords =
            AlumniStorage.read(
                AlumniStorage.keys.employabilityRecords,
                []
            ) || [];

    } catch (error) {

        console.error(
            "Unable to load local data:",
            error
        );

        accounts = [];
        submissions = [];
        documents = [];
        alumniEmployabilityRecords = [];

    }


    /*
        Rebuild system accounts using DEFAULT_ACCOUNTS
        as the authoritative account identity.

        Saved username/password changes are preserved
        as long as they belong to the correct account ID.
    */

    const storedAccounts =
        Array.isArray(accounts)
            ? [...accounts]
            : [];


    const rebuiltAccounts =
        DEFAULT_ACCOUNTS.map(
            defaultAccount => {

                let storedAccount =
                    storedAccounts.find(
                        account =>
                            account.id ===
                            defaultAccount.id
                    );


                /*
                    Compatibility for old saved accounts
                    that may not have had IDs yet.
                */

                if (!storedAccount) {

                    storedAccount =
                        storedAccounts.find(
                            account => {

                                if (
                                    defaultAccount.role ===
                                    "head"
                                ) {

                                    return (
                                        account.role ===
                                        "head"
                                    );

                                }


                                return (
                                    account.role ===
                                        "coordinator" &&

                                    account.deliveryUnit ===
                                        defaultAccount.deliveryUnit
                                );

                            }
                        );

                }


                return {

                    ...defaultAccount,

                    username:
                        storedAccount?.username ||
                        defaultAccount.username,

                    password:
                        storedAccount?.password ||
                        defaultAccount.password

                };

            }
        );


    /*
        Repair corrupted duplicate usernames.

        Example:
        HEAD and GS accidentally both saved as "head".

        If that happens, affected accounts are restored
        to their own default credentials.
    */

    const usernameMap =
        new Map();


    rebuiltAccounts.forEach(
        account => {

            const username =
                String(
                    account.username || ""
                )
                .trim()
                .toLowerCase();


            if (!username)
                return;


            if (
                !usernameMap.has(
                    username
                )
            ) {

                usernameMap.set(
                    username,
                    []
                );

            }


            usernameMap
                .get(
                    username
                )
                .push(
                    account
                );

        }
    );


    usernameMap.forEach(
        duplicateAccounts => {

            if (
                duplicateAccounts.length <=
                1
            ) {

                return;

            }


            duplicateAccounts.forEach(
                account => {

                    const defaultAccount =
                        DEFAULT_ACCOUNTS.find(
                            item =>
                                item.id ===
                                account.id
                        );


                    if (!defaultAccount)
                        return;


                    console.warn(
                        "Duplicate username repaired:",
                        account.username,
                        "→",
                        defaultAccount.username
                    );


                    account.username =
                        defaultAccount.username;

                    account.password =
                        defaultAccount.password;

                }
            );

        }
    );


    accounts =
        rebuiltAccounts;


    if (
        !Array.isArray(
            alumniEmployabilityRecords
        )
    ) {

        alumniEmployabilityRecords = [];

    }


    saveData();

}function saveDataLegacy() {

    syncApplicationState();

    try {

        AlumniStorage.write(
            AlumniStorage.keys.accounts,
            accounts
        );

        AlumniStorage.write(
            AlumniStorage.keys.submissions,
            submissions
        );

        AlumniStorage.write(
            AlumniStorage.keys.documents,
            documents
        );

        AlumniStorage.write(
            AlumniStorage.keys.employabilityRecords,
            alumniEmployabilityRecords
        );

    } catch (error) {

        console.error(
            "Unable to save local data:",
            error
        );

    }

}

/* =========================================================
   COORDINATOR DELIVERY UNIT DISPLAY - EXTENDED
========================================================= */

function updateCoordinatorUnitDisplays() {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const unit =
        currentUser.deliveryUnit;

    const ids = [

        "coordinatorDeliveryUnit",

        "employabilityDeliveryUnit",
        "employabilityDeliveryUnitInput",

        "alumniDeliveryUnitInput",

        "engagementDeliveryUnit",
        "engagementDeliveryUnitInput",

        "historyDeliveryUnit"

    ];

    ids.forEach(id => {

        const element =
            document.getElementById(id);

        if (!element)
            return;

        if (
            element.tagName === "INPUT" ||
            element.tagName === "TEXTAREA"
        ) {

            element.value =
                unit;

        } else {

            element.textContent =
                unit;

        }

    });

}

/* =========================================================
   EMPLOYABILITY INITIALIZATION
========================================================= */

/* =========================================================
   EMPLOYABILITY TABS - COORDINATOR
========================================================= */

function initializeEmployabilityTabs() {

    document
        .querySelectorAll(
            "[data-employability-tab]"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    showEmployabilityTab(
                        button.dataset.employabilityTab
                    );

                }
            );

        });

}

function showEmployabilityTab(tabName) {

    const panelMap = {

        "add-record":
            "employabilityAddRecordPanel",

        records:
            "employabilityRecordsPanel",

        summary:
            "employabilitySummaryPanel"

    };

    const panelId =
        panelMap[tabName] ||
        panelMap["add-record"];

    document
        .querySelectorAll(
            "#submitEmployability .employability-tab-panel"
        )
        .forEach(panel => {

            panel.classList.add(
                "hidden"
            );

        });

    document
        .getElementById(
            panelId
        )
        ?.classList.remove(
            "hidden"
        );

    document
        .querySelectorAll(
            "#submitEmployability [data-employability-tab]"
        )
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.employabilityTab ===
                tabName
            );

        });

    if (tabName === "add-record") {

        updateCoordinatorUnitDisplays();

        populateEmployabilityPrograms();

    }

    if (tabName === "records") {

        populateCoordinatorAlumniEmployabilityRecords();

        populateIndividualEmployabilityFilterOptions();

        populateIndividualEmployabilityYears();

    }

    if (tabName === "summary") {

        populateEmployabilityPrograms();

        populateSummaryYearOptions();

        updateComputedEmployabilitySummary();

    }

}

/* =========================================================
   EMPLOYABILITY TABS - HEAD
========================================================= */

function initializeHeadEmployabilityTabs() {

    document
        .querySelectorAll(
            "[data-head-employability-tab]"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    showHeadEmployabilityTab(
                        button.dataset.headEmployabilityTab
                    );

                }
            );

        });

}

function showHeadEmployabilityTab(tabName) {

    const summaryPanel =
        document.getElementById(
            "headEmployabilitySummaryPanel"
        );

    const individualPanel =
        document.getElementById(
            "headEmployabilityIndividualPanel"
        );

    if (
        tabName ===
        "individual"
    ) {

        summaryPanel?.classList.add(
            "hidden"
        );

        individualPanel?.classList.remove(
            "hidden"
        );

        populateHeadAlumniEmployabilityRecords();

    } else {

        individualPanel?.classList.add(
            "hidden"
        );

        summaryPanel?.classList.remove(
            "hidden"
        );

        populateHeadEmployability();

    }

    document
        .querySelectorAll(
            "[data-head-employability-tab]"
        )
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.headEmployabilityTab ===
                tabName
            );

        });

}

/* =========================================================
   PROGRAM SELECTORS - EXTENDED
========================================================= */

function populateEmployabilityPrograms() {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const unit =
        getDeliveryUnit(
            currentUser.deliveryUnit
        );

    if (!unit)
        return;

    [
        "alumniProgram",
        "employabilityProgram",
        "alumniEmployabilityProgramFilter"
    ]
        .forEach(id => {

            const select =
                document.getElementById(id);

            if (
                !select ||
                select.tagName !== "SELECT"
            ) {

                return;

            }

            const previous =
                select.value;

            const defaultText =
                id ===
                    "alumniEmployabilityProgramFilter"

                    ? "All Programs / Courses"

                    : "Select Program / Course";

            select.innerHTML =
                "";

            const defaultOption =
                document.createElement(
                    "option"
                );

            defaultOption.value =
                "";

            defaultOption.textContent =
                defaultText;

            select.appendChild(
                defaultOption
            );

            unit.programs.forEach(program => {

                const option =
                    document.createElement(
                        "option"
                    );

                option.value =
                    program;

                option.textContent =
                    program;

                select.appendChild(
                    option
                );

            });

            if (
                unit.programs.includes(
                    previous
                )
            ) {

                select.value =
                    previous;

            }

        });

}

/* =========================================================
   EMPLOYMENT STATUS CONDITIONAL FIELDS
========================================================= */

function initializeAlumniEmploymentStatus() {

    document
        .getElementById(
            "alumniEmploymentStatus"
        )
        ?.addEventListener(
            "change",
            updateAlumniEmploymentConditionalFields
        );

    updateAlumniEmploymentConditionalFields();

}

function updateAlumniEmploymentConditionalFields() {

    const status =
        document.getElementById(
            "alumniEmploymentStatus"
        )?.value || "";

    const employedPanel =
        document.getElementById(
            "alumniEmployedDetails"
        );

    const selfEmployedPanel =
        document.getElementById(
            "alumniSelfEmployedDetails"
        );

    const otherPanel =
        document.getElementById(
            "alumniOtherStatusDetails"
        );

    employedPanel?.classList.toggle(
        "hidden",
        status !== "Employed"
    );

    selfEmployedPanel?.classList.toggle(
        "hidden",
        status !== "Self-Employed"
    );

    otherPanel?.classList.toggle(
        "hidden",
        status !== "Others"
    );

    setRequired(
        "alumniEmploymentSector",
        status === "Employed"
    );

    setRequired(
        "alumniEmploymentRelatedDegree",
        status === "Employed"
    );

    setRequired(
        "alumniSelfEmploymentRelatedDegree",
        status === "Self-Employed"
    );

    setRequired(
        "alumniOtherStatus",
        status === "Others"
    );

}
/* =========================================================
   SAVE / UPDATE INDIVIDUAL ALUMNI RECORD
========================================================= */

function handleIndividualAlumniEmployabilitySubmission(
    event
) {

    event.preventDefault();

    if (
        !currentUser ||
        currentUser.role !== "coordinator"
    ) {

        return;

    }

    /* =====================================================
           PERSONAL INFORMATION
        ===================================================== */

    const lastName =
        getUppercaseInputValue(
            "alumniLastName"
        );

    const firstName =
        getUppercaseInputValue(
            "alumniFirstName"
        );

    const middleName =
        getUppercaseInputValue(
            "alumniMiddleName"
        ) ||
        getUppercaseInputValue(
            "alumniMiddleInitial"
        );

    const suffix =
        getUppercaseInputValue(
            "alumniSuffix"
        );

    const sex =
        getUppercaseInputValue(
            "alumniSex"
        );

    const dateOfBirth =
        document.getElementById(
            "alumniDateOfBirth"
        )?.value || "";

    const civilStatus =
        getUppercaseInputValue(
            "alumniCivilStatus"
        );

    const studentNumber =
        getUppercaseInputValue(
            "alumniStudentNumber"
        );

    const contactNumber =
        (
            document.getElementById(
                "alumniContactNumber"
            )?.value || ""
        )
            .trim();

    const emailAddress =
        (
            document.getElementById(
                "alumniEmailAddress"
            )?.value || ""
        )
            .trim()
            .toLowerCase();

    const fullName =
        [
            firstName,
            middleName,
            lastName,
            suffix
        ]
            .filter(Boolean)
            .join(" ");

    /* =====================================================
           PRESENT ADDRESS
        ===================================================== */

    const addressType =
        document.getElementById(
            "alumniCountry"
        )?.value === "OTHER"

            ? "INTERNATIONAL"

            : "PHILIPPINES";

    let country = "";
    let province = "";
    let municipality = "";
    let barangay = "";
    let purok = "";
    let houseNumber = "";

    let internationalCountry = "";
    let internationalProvince = "";
    let internationalCity = "";
    let internationalPostalCode = "";
    let internationalAddress = "";

    let presentAddress = "";

    if (
        addressType ===
        "PHILIPPINES"
    ) {

        country =
            "PHILIPPINES";

        province =
            getUppercaseInputValue(
                "alumniProvince"
            );

        municipality =
            getUppercaseInputValue(
                "alumniMunicipality"
            );

        barangay =
            getUppercaseInputValue(
                "alumniBarangay"
            );

        purok =
            getUppercaseInputValue(
                "alumniPurok"
            );

        houseNumber =
            getUppercaseInputValue(
                "alumniHouseNumber"
            );

        presentAddress =
            [
                houseNumber,
                purok,
                barangay,
                municipality,
                province,
                country
            ]
                .filter(Boolean)
                .join(", ");

    } else {

        internationalCountry =
            getUppercaseInputValue(
                "alumniInternationalCountry"
            );

        internationalProvince =
            getUppercaseInputValue(
                "alumniInternationalProvince"
            );

        internationalCity =
            getUppercaseInputValue(
                "alumniInternationalCity"
            );

        internationalPostalCode =
            getUppercaseInputValue(
                "alumniInternationalPostalCode"
            );

        internationalAddress =
            getUppercaseInputValue(
                "alumniInternationalAddress"
            );

        country =
            internationalCountry;

        presentAddress =
            [
                internationalAddress,
                internationalCity,
                internationalProvince,
                internationalPostalCode,
                internationalCountry
            ]
                .filter(Boolean)
                .join(", ");

    }

    /* =====================================================
           ACADEMIC INFORMATION
        ===================================================== */

    const year =
        Number(
            document.getElementById(
                "alumniBatchYear"
            )?.value
        );

    const program =
        document.getElementById(
            "alumniProgram"
        )?.value || "";

    /* =====================================================
           EMPLOYMENT INFORMATION
        ===================================================== */

    const employmentStatus =
        document.getElementById(
            "alumniEmploymentStatus"
        )?.value || "";

    const employmentSector =
        employmentStatus === "Employed"

            ? getUppercaseInputValue(
                "alumniEmploymentSector"
            )

            : "";

    const employmentRelatedDegree =
        employmentStatus === "Employed"

            ? document.getElementById(
                "alumniEmploymentRelatedDegree"
            )?.value || ""

            : employmentStatus === "Self-Employed"

                ? document.getElementById(
                    "alumniSelfEmploymentRelatedDegree"
                )?.value || ""

                : "";

    const companyAgency =
        employmentStatus === "Employed"

            ? getUppercaseInputValue(
                "alumniCompanyAgency"
            )

            : "";

    const jobPosition =
        employmentStatus === "Employed"

            ? getUppercaseInputValue(
                "alumniJobPosition"
            )

            : "";

    const businessName =
        employmentStatus === "Self-Employed"

            ? getUppercaseInputValue(
                "alumniBusinessName"
            )

            : "";

    const businessNature =
        employmentStatus === "Self-Employed"

            ? getUppercaseInputValue(
                "alumniBusinessNature"
            )

            : "";

    const otherStatus =
        employmentStatus === "Others"

            ? getUppercaseInputValue(
                "alumniOtherStatus"
            )

            : "";

    const remarks =
        getUppercaseInputValue(
            "alumniEmployabilityRemarks"
        );

    /* =====================================================
           VALIDATION
        ===================================================== */

    if (
        !lastName ||
        !firstName
    ) {

        return showNotification(
            "Name Required",
            "Enter the alumnus/alumna's first name and last name.",
            "error"
        );

    }

    if (
        contactNumber &&
        !/^[0-9+()\-\s]{7,20}$/.test(contactNumber)
    ) {

        return showNotification(
            "Invalid Contact Number",
            "Enter a valid contact number.",
            "error"
        );

    }

    if (
        emailAddress &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            emailAddress
        )
    ) {

        return showNotification(
            "Invalid Email",
            "Enter a valid email address.",
            "error"
        );

    }

    if (
        addressType ===
        "PHILIPPINES" &&
        (
            !province ||
            !municipality ||
            !barangay
        )
    ) {

        return showNotification(
            "Address Required",
            "Select the Province, City / Municipality, and Barangay.",
            "error"
        );

    }

    if (
        addressType ===
        "INTERNATIONAL" &&
        (
            !internationalCountry ||
            !internationalCity ||
            !internationalAddress
        )
    ) {

        return showNotification(
            "International Address Required",
            "Select the country and city, then enter the street / full address.",
            "error"
        );

    }

    if (
        !Number.isInteger(year) ||
        year < 2000 ||
        year > 2100
    ) {

        return showNotification(
            "Invalid Batch",
            "Enter a valid graduation year / batch.",
            "error"
        );

    }

    const unit =
        getDeliveryUnit(
            currentUser.deliveryUnit
        );

    if (
        !program ||
        !unit ||
        !unit.programs.includes(
            program
        )
    ) {

        return showNotification(
            "Program Required",
            "Select a valid Program / Course under your assigned Delivery Unit.",
            "error"
        );

    }

    if (!employmentStatus) {

        return showNotification(
            "Employment Status Required",
            "Select the alumnus/alumna's current employment status.",
            "error"
        );

    }

    if (
        employmentStatus === "Employed" &&
        !employmentSector
    ) {

        return showNotification(
            "Employment Sector Required",
            "Indicate whether the alumnus/alumna works in the Public / Government or Private sector.",
            "error"
        );

    }

    if (
        employmentStatus === "Employed" &&
        !employmentRelatedDegree
    ) {

        return showNotification(
            "Related to Degree Required",
            "Indicate whether the alumnus/alumna's employment is related to the degree.",
            "error"
        );

    }

    if (
        employmentStatus === "Self-Employed" &&
        !employmentRelatedDegree
    ) {

        return showNotification(
            "Related to Degree Required",
            "Indicate whether the alumnus/alumna's self-employment is related to the degree.",
            "error"
        );

    }

    if (
        employmentStatus === "Others" &&
        !otherStatus
    ) {

        return showNotification(
            "Status Details Required",
            "Specify the alumnus/alumna's employment status.",
            "error"
        );

    }

    /* =====================================================
           DUPLICATE CHECKS
        ===================================================== */

    const duplicate =
        alumniEmployabilityRecords.some(
            record =>
                record.id !==
                editingAlumniEmployabilityId &&

                record.deliveryUnit ===
                currentUser.deliveryUnit &&

                record.program ===
                program &&

                Number(record.year) ===
                year &&

                normalizeText(
                    record.fullName
                ) ===
                normalizeText(
                    fullName
                )
        );

    if (duplicate) {

        return showNotification(
            "Duplicate Alumni Record",
            "An alumni record with the same name, program, and batch already exists.",
            "error"
        );

    }

    if (studentNumber) {

        const duplicateStudentNumber =
            alumniEmployabilityRecords.some(
                record =>
                    record.id !==
                    editingAlumniEmployabilityId &&

                    normalizeText(
                        record.studentNumber || ""
                    ) ===
                    normalizeText(
                        studentNumber
                    )
            );

        if (duplicateStudentNumber) {

            return showNotification(
                "Duplicate Student Number",
                "An alumni record with the same student number already exists.",
                "error"
            );

        }

    }

    /* =====================================================
           SAVE / UPDATE
        ===================================================== */

    const existingIndex =
        alumniEmployabilityRecords.findIndex(
            record =>
                record.id ===
                editingAlumniEmployabilityId
        );

    const now =
        new Date()
            .toISOString();

    const record = {

        id:
            existingIndex >= 0
                ? alumniEmployabilityRecords[
                    existingIndex
                ].id
                : generateId(
                    "ALUM"
                ),

        /* Personal */

        lastName,
        firstName,
        middleName,
        suffix,
        fullName,
        sex,
        dateOfBirth,
        civilStatus,
        studentNumber,
        contactNumber,
        emailAddress,

        /* Address */

        addressType,
        country,
        province,
        municipality,
        barangay,
        purok,
        houseNumber,

        internationalCountry,
        internationalProvince,
        internationalCity,
        internationalPostalCode,
        internationalAddress,

        presentAddress,

        /* Academic */

        year,

        deliveryUnit:
            currentUser.deliveryUnit,

        program,

        /* Employment */

        employmentStatus,
        employmentSector,
        employmentRelatedDegree,
        companyAgency,
        jobPosition,
        businessName,
        businessNature,
        otherStatus,

        remarks,

        /* System */

        encodedBy:
            currentUser.name,

        username:
            currentUser.username,

        createdAt:
            existingIndex >= 0
                ? alumniEmployabilityRecords[
                    existingIndex
                ].createdAt || now
                : now,

        updatedAt:
            now

    };

    if (existingIndex >= 0) {

        alumniEmployabilityRecords[
            existingIndex
        ] = record;

    } else {

        alumniEmployabilityRecords.push(
            record
        );

    }

    saveData();

    const wasEditing =
        existingIndex >= 0;

    editingAlumniEmployabilityId =
        null;

    resetIndividualAlumniEmployabilityForm();

    populateIndividualEmployabilityYears();

    populateIndividualEmployabilityFilterOptions();

    populateCoordinatorAlumniEmployabilityRecords();

    populateSummaryYearOptions();

    updateComputedEmployabilitySummary();

    populateHeadEmployabilityFilterOptions();

    showNotification(
        wasEditing
            ? "Alumni Record Updated"
            : "Alumni Record Saved",

        wasEditing
            ? `${fullName}'s employability record has been updated.`
            : `${fullName}'s employability record has been added.`,

        "success"
    );

    showEmployabilityTab(
        "records"
    );

}

/* =========================================================
   RESET INDIVIDUAL ALUMNI FORM
========================================================= */

function resetIndividualAlumniEmployabilityForm() {

    const form =
        document.getElementById(
            "alumniEmployabilityForm"
        );

    form?.reset();

    editingAlumniEmployabilityId =
        null;

    updateCoordinatorUnitDisplays();

    populateEmployabilityPrograms();

    setSelectValue(
        "alumniCountry",
        "PHILIPPINES"
    );

    toggleAlumniAddressMode();

    resetPhilippineAddressDropdowns();

    loadPhilippineProvinces();

    setInputValue(
        "alumniPurok",
        ""
    );

    setInputValue(
        "alumniHouseNumber",
        ""
    );

    clearInternationalAddressFields();

    updateAlumniEmploymentConditionalFields();

}

/* =========================================================
   ADDRESS REFERENCE
   PHILIPPINES:
   PSGC Cloud v2
   Province -> City / Municipality -> Barangay

INTERNATIONAL:
   CountriesNow reference API
   Country -> State / Province / Region -> City

The main script only contains the cascading logic.
   Geographic reference lists are loaded when needed.
========================================================= */

const PSGC_API_BASE = AlumniAddressApis.psgc.baseUrl;
const WORLD_ADDRESS_API_BASE = AlumniAddressApis.international.baseUrl;

/* =========================================================
   INITIALIZE ADDRESS FIELDS
========================================================= */

function initializeAlumniAddressFields() {

    const countryModeSelect =
        document.getElementById(
            "alumniCountry"
        );

    const provinceSelect =
        document.getElementById(
            "alumniProvince"
        );

    const municipalitySelect =
        document.getElementById(
            "alumniMunicipality"
        );

    const internationalCountrySelect =
        document.getElementById(
            "alumniInternationalCountry"
        );

    const internationalProvinceSelect =
        document.getElementById(
            "alumniInternationalProvince"
        );

    if (
        !countryModeSelect ||
        !provinceSelect ||
        !municipalitySelect
    ) {

        return;

    }

    countryModeSelect.addEventListener(
        "change",
        async () => {

            toggleAlumniAddressMode();

            if (
                countryModeSelect.value ===
                "PHILIPPINES"
            ) {

                clearInternationalAddressFields();

                resetPhilippineAddressDropdowns();

                await loadPhilippineProvinces();

            } else {

                resetPhilippineAddressDropdowns();

                await loadInternationalCountries();

            }

        }
    );

    provinceSelect.addEventListener(
        "change",
        async () => {

            const selectedOption =
                provinceSelect.options[
                provinceSelect.selectedIndex
                ];

            const provinceCode =
                selectedOption?.dataset
                    ?.psgcCode || "";

            resetAlumniMunicipalityDropdown();

            resetAlumniBarangayDropdown();

            if (!provinceCode)
                return;

            await loadPhilippineMunicipalities(
                provinceCode
            );

        }
    );

    municipalitySelect.addEventListener(
        "change",
        async () => {

            const selectedOption =
                municipalitySelect.options[
                municipalitySelect.selectedIndex
                ];

            const municipalityCode =
                selectedOption?.dataset
                    ?.psgcCode || "";

            resetAlumniBarangayDropdown();

            if (!municipalityCode)
                return;

            await loadPhilippineBarangays(
                municipalityCode
            );

        }
    );

    internationalCountrySelect
        ?.addEventListener(
            "change",
            async () => {

                const selectedOption =
                    internationalCountrySelect.options[
                    internationalCountrySelect.selectedIndex
                    ];

                const apiCountryName =
                    selectedOption?.dataset
                        ?.apiName || "";

                resetInternationalProvinceDropdown();

                resetInternationalCityDropdown();

                if (!apiCountryName)
                    return;

                await loadInternationalStates(
                    apiCountryName
                );

            }
        );

    internationalProvinceSelect
        ?.addEventListener(
            "change",
            async () => {

                const countryOption =
                    internationalCountrySelect
                        ?.options[
                    internationalCountrySelect.selectedIndex
                    ];

                const stateOption =
                    internationalProvinceSelect.options[
                    internationalProvinceSelect.selectedIndex
                    ];

                const apiCountryName =
                    countryOption?.dataset
                        ?.apiName || "";

                const apiStateName =
                    stateOption?.dataset
                        ?.apiName || "";

                resetInternationalCityDropdown();

                if (!apiCountryName)
                    return;

                /*
                                    Some countries do not have a meaningful
                                    state/province hierarchy. In that case,
                                    load the country's cities directly.
                                */

                if (
                    internationalProvinceSelect.value ===
                    "NOT APPLICABLE"
                ) {

                    await loadInternationalCitiesByCountry(
                        apiCountryName
                    );

                    return;

                }

                if (!apiStateName)
                    return;

                await loadInternationalCitiesByState(
                    apiCountryName,
                    apiStateName
                );

            }
        );

    setSelectValue(
        "alumniCountry",
        countryModeSelect.value ||
        "PHILIPPINES"
    );

    toggleAlumniAddressMode();

    resetPhilippineAddressDropdowns();

    clearInternationalAddressFields();

    if (
        countryModeSelect.value ===
        "OTHER"
    ) {

        loadInternationalCountries();

    } else {

        loadPhilippineProvinces();

    }

}

/* =========================================================
   ADDRESS MODE
========================================================= */

function toggleAlumniAddressMode() {

    const countryMode =
        document.getElementById(
            "alumniCountry"
        )?.value ||
        "PHILIPPINES";

    const philippineFields =
        document.getElementById(
            "philippineAddressFields"
        );

    const internationalFields =
        document.getElementById(
            "internationalAddressFields"
        );

    const isPhilippines =
        countryMode ===
        "PHILIPPINES";

    philippineFields
        ?.classList.toggle(
            "hidden",
            !isPhilippines
        );

    internationalFields
        ?.classList.toggle(
            "hidden",
            isPhilippines
        );

    setAddressFieldsRequiredState(
        isPhilippines
    );

}

function setAddressFieldsRequiredState(
    isPhilippines
) {

    [
        "alumniProvince",
        "alumniMunicipality",
        "alumniBarangay"
    ]
        .forEach(
            id => {

                const element =
                    document.getElementById(
                        id
                    );

                if (element) {

                    element.required =
                        isPhilippines;

                }

            }
        );

    [
        "alumniInternationalCountry",
        "alumniInternationalCity",
        "alumniInternationalAddress"
    ]
        .forEach(
            id => {

                const element =
                    document.getElementById(
                        id
                    );

                if (element) {

                    element.required =
                        !isPhilippines;

                }

            }
        );

    /*
            State / Province / Region is intentionally not
            universally required because some countries do not
            have an applicable intermediate administrative level.
        */

    const internationalProvince =
        document.getElementById(
            "alumniInternationalProvince"
        );

    if (internationalProvince) {

        internationalProvince.required =
            false;

    }

}

/* =========================================================
   PHILIPPINE PROVINCES
========================================================= */

async function loadPhilippineProvinces(
    selectedProvince = "",
    selectedMunicipality = "",
    selectedBarangay = ""
) {

    const select =
        document.getElementById(
            "alumniProvince"
        );

    if (!select)
        return;

    select.disabled =
        true;

    select.innerHTML = `
        <option value="">
            Loading Provinces...
        </option>
    `;

    let provinces =
        getCachedAddressReference(
            "provinces"
        );

    if (
        !Array.isArray(provinces) ||
        provinces.length === 0
    ) {

        try {

            provinces =
                await fetchPSGCCollection(
                    `${PSGC_API_BASE}/provinces`
                );

            provinces =
                provinces
                    .map(
                        item => ({
                            code:
                                String(
                                    item?.code || ""
                                ),

                            name:
                                String(
                                    item?.name || ""
                                )
                                    .trim()
                                    .toUpperCase()
                        })
                    )
                    .filter(
                        item =>
                            item.code &&
                            item.name
                    )
                    .sort(
                        (a, b) =>
                            a.name.localeCompare(
                                b.name
                            )
                    );

            cacheAddressReference(
                "provinces",
                provinces
            );

        } catch (error) {

            console.error(
                "Unable to load Philippine provinces:",
                error
            );

            showNotification(
                "Address Reference Unavailable",
                "Unable to load the Philippine province list. Check your internet connection and try again.",
                "error"
            );

            resetAlumniProvinceDropdown();

            return;

        }

    }

    select.innerHTML = `
        <option value="">
            Select Province
        </option>
    `;

    provinces.forEach(
        province => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                province.name;

            option.textContent =
                province.name;

            option.dataset.psgcCode =
                province.code;

            select.appendChild(
                option
            );

        }
    );

    select.disabled =
        false;

    const normalizedProvince =
        String(
            selectedProvince || ""
        )
            .trim()
            .toUpperCase();

    const selectedProvinceItem =
        provinces.find(
            item =>
                item.name ===
                normalizedProvince
        );

    if (
        selectedProvinceItem
    ) {

        select.value =
            selectedProvinceItem.name;

        await loadPhilippineMunicipalities(
            selectedProvinceItem.code,
            selectedMunicipality,
            selectedBarangay
        );

    }

}

/* =========================================================
   PHILIPPINE CITIES / MUNICIPALITIES
========================================================= */

async function loadPhilippineMunicipalities(
    provinceCode,
    selectedMunicipality = "",
    selectedBarangay = ""
) {

    const select =
        document.getElementById(
            "alumniMunicipality"
        );

    if (!select)
        return;

    select.disabled =
        true;

    select.innerHTML = `
        <option value="">
            Loading Cities / Municipalities...
        </option>
    `;

    const cacheKey =
        `municipalities:${provinceCode}`;

    let municipalities =
        getCachedAddressReference(
            cacheKey
        );

    if (
        !Array.isArray(municipalities) ||
        municipalities.length === 0
    ) {

        try {

            municipalities =
                await fetchPSGCCollection(
                    `${PSGC_API_BASE}/provinces/${encodeURIComponent(
                        provinceCode
                    )}/cities-municipalities`
                );

            municipalities =
                municipalities
                    .map(
                        item => ({
                            code:
                                String(
                                    item?.code || ""
                                ),

                            name:
                                String(
                                    item?.name || ""
                                )
                                    .trim()
                                    .toUpperCase(),

                            type:
                                String(
                                    item?.type || ""
                                )
                                    .trim()
                                    .toUpperCase()
                        })
                    )
                    .filter(
                        item =>
                            item.code &&
                            item.name
                    )
                    .sort(
                        (a, b) =>
                            a.name.localeCompare(
                                b.name
                            )
                    );

            cacheAddressReference(
                cacheKey,
                municipalities
            );

        } catch (error) {

            console.error(
                "Unable to load Philippine cities / municipalities:",
                error
            );

            showNotification(
                "Address Reference Unavailable",
                "Unable to load cities and municipalities for the selected province.",
                "error"
            );

            resetAlumniMunicipalityDropdown();

            return;

        }

    }

    select.innerHTML = `
        <option value="">
            Select City / Municipality
        </option>
    `;

    municipalities.forEach(
        municipality => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                municipality.name;

            option.textContent =
                municipality.name;

            option.dataset.psgcCode =
                municipality.code;

            select.appendChild(
                option
            );

        }
    );

    select.disabled =
        false;

    const normalizedMunicipality =
        String(
            selectedMunicipality || ""
        )
            .trim()
            .toUpperCase();

    const selectedMunicipalityItem =
        municipalities.find(
            item =>
                item.name ===
                normalizedMunicipality
        );

    if (
        selectedMunicipalityItem
    ) {

        select.value =
            selectedMunicipalityItem.name;

        await loadPhilippineBarangays(
            selectedMunicipalityItem.code,
            selectedBarangay
        );

    }

}

/* =========================================================
   PHILIPPINE BARANGAYS
========================================================= */

async function loadPhilippineBarangays(
    municipalityCode,
    selectedBarangay = ""
) {

    const select =
        document.getElementById(
            "alumniBarangay"
        );

    if (!select)
        return;

    select.disabled =
        true;

    select.innerHTML = `
        <option value="">
            Loading Barangays...
        </option>
    `;

    const cacheKey =
        `barangays:${municipalityCode}`;

    let barangays =
        getCachedAddressReference(
            cacheKey
        );

    if (
        !Array.isArray(barangays) ||
        barangays.length === 0
    ) {

        try {

            barangays =
                await fetchPSGCCollection(
                    `${PSGC_API_BASE}/cities-municipalities/${encodeURIComponent(
                        municipalityCode
                    )}/barangays`
                );

            barangays =
                barangays
                    .map(
                        item => ({
                            code:
                                String(
                                    item?.code || ""
                                ),

                            name:
                                String(
                                    item?.name || ""
                                )
                                    .trim()
                                    .toUpperCase()
                        })
                    )
                    .filter(
                        item =>
                            item.code &&
                            item.name
                    )
                    .sort(
                        (a, b) =>
                            a.name.localeCompare(
                                b.name
                            )
                    );

            cacheAddressReference(
                cacheKey,
                barangays
            );

        } catch (error) {

            console.error(
                "Unable to load Philippine barangays:",
                error
            );

            showNotification(
                "Address Reference Unavailable",
                "Unable to load barangays for the selected City / Municipality.",
                "error"
            );

            resetAlumniBarangayDropdown();

            return;

        }

    }

    select.innerHTML = `
        <option value="">
            Select Barangay
        </option>
    `;

    barangays.forEach(
        barangay => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                barangay.name;

            option.textContent =
                barangay.name;

            option.dataset.psgcCode =
                barangay.code;

            select.appendChild(
                option
            );

        }
    );

    select.disabled =
        false;

    const normalizedBarangay =
        String(
            selectedBarangay || ""
        )
            .trim()
            .toUpperCase();

    if (
        barangays.some(
            item =>
                item.name ===
                normalizedBarangay
        )
    ) {

        select.value =
            normalizedBarangay;

    }

}

/* =========================================================
   PSGC FETCH / CACHE
========================================================= */

async function fetchPSGCCollection(
    url
) {

    return AlumniAddressApis.psgc.fetchCollection(url);

}

function getCachedAddressReference(
    key
) {

    return AlumniAddressCache.readPhilippine(key);

}

function cacheAddressReference(
    key,
    value
) {

    try {
        AlumniAddressCache.writePhilippine(key, value);
    } catch (error) {
        console.warn(
            "Unable to cache Philippine address reference:",
            error
        );
    }

}

/* =========================================================
   INTERNATIONAL COUNTRIES
========================================================= */

async function loadInternationalCountries(
    selectedCountry = "",
    selectedProvince = "",
    selectedCity = ""
) {

    const select =
        document.getElementById(
            "alumniInternationalCountry"
        );

    if (!select)
        return;

    select.disabled =
        true;

    select.innerHTML = `
        <option value="">
            Loading Countries...
        </option>
    `;

    let countries =
        getCachedWorldAddressReference(
            "countriesWithStates"
        );

    if (
        !Array.isArray(countries) ||
        countries.length === 0
    ) {

        try {

            const rawCountries =
                await AlumniAddressApis.international
                    .fetchCountriesWithStates();

            countries =
                rawCountries
                    .map(
                        item => ({
                            apiName:
                                String(
                                    item?.name || ""
                                )
                                    .trim(),

                            name:
                                String(
                                    item?.name || ""
                                )
                                    .trim()
                                    .toUpperCase(),

                            iso2:
                                String(
                                    item?.iso2 || ""
                                )
                                    .trim()
                                    .toUpperCase(),

                            iso3:
                                String(
                                    item?.iso3 || ""
                                )
                                    .trim()
                                    .toUpperCase(),

                            states:
                                Array.isArray(
                                    item?.states
                                )
                                    ? item.states
                                        .map(
                                            state => ({
                                                apiName:
                                                    String(
                                                        state?.name || ""
                                                    )
                                                        .trim(),

                                                name:
                                                    String(
                                                        state?.name || ""
                                                    )
                                                        .trim()
                                                        .toUpperCase(),

                                                stateCode:
                                                    String(
                                                        state?.state_code || ""
                                                    )
                                                        .trim()
                                                        .toUpperCase()
                                            })
                                        )
                                        .filter(
                                            state =>
                                                state.apiName &&
                                                state.name
                                        )
                                    : []
                        })
                    )
                    .filter(
                        item =>
                            item.apiName &&
                            item.name &&
                            item.name !==
                            "PHILIPPINES"
                    )
                    .sort(
                        (a, b) =>
                            a.name.localeCompare(
                                b.name
                            )
                    );

            cacheWorldAddressReference(
                "countriesWithStates",
                countries
            );

        } catch (error) {

            console.error(
                "Unable to load international countries:",
                error
            );

            showNotification(
                "International Address Unavailable",
                "Unable to load the international country list. Check your internet connection and try again.",
                "error"
            );

            resetInternationalCountryDropdown();

            return;

        }

    }

    select.innerHTML = `
        <option value="">
            Select Country
        </option>
    `;

    countries.forEach(
        country => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                country.name;

            option.textContent =
                country.name;

            option.dataset.apiName =
                country.apiName;

            option.dataset.iso2 =
                country.iso2;

            option.dataset.iso3 =
                country.iso3;

            select.appendChild(
                option
            );

        }
    );

    select.disabled =
        false;

    const normalizedCountry =
        String(
            selectedCountry || ""
        )
            .trim()
            .toUpperCase();

    const selectedCountryItem =
        countries.find(
            item =>
                item.name ===
                normalizedCountry ||
                item.iso2 ===
                normalizedCountry ||
                item.iso3 ===
                normalizedCountry
        );

    if (
        selectedCountryItem
    ) {

        select.value =
            selectedCountryItem.name;

        await loadInternationalStates(
            selectedCountryItem.apiName,
            selectedProvince,
            selectedCity
        );

    }

}

/* =========================================================
   INTERNATIONAL STATES / PROVINCES / REGIONS
========================================================= */

async function loadInternationalStates(
    apiCountryName,
    selectedProvince = "",
    selectedCity = ""
) {

    const select =
        document.getElementById(
            "alumniInternationalProvince"
        );

    if (!select)
        return;

    resetInternationalProvinceDropdown();

    resetInternationalCityDropdown();

    const countries =
        getCachedWorldAddressReference(
            "countriesWithStates"
        ) || [];

    const country =
        countries.find(
            item =>
                normalizeText(
                    item.apiName
                ) ===
                normalizeText(
                    apiCountryName
                )
        );

    const states =
        Array.isArray(
            country?.states
        )
            ? country.states
            : [];

    /*
            Countries with no intermediate administrative
            level remain valid. Cities are loaded directly.
        */

    if (
        states.length === 0
    ) {

        select.innerHTML = `
            <option value="NOT APPLICABLE">
                NOT APPLICABLE
            </option>
        `;

        select.value =
            "NOT APPLICABLE";

        select.disabled =
            false;

        await loadInternationalCitiesByCountry(
            apiCountryName,
            selectedCity
        );

        return;

    }

    select.innerHTML = `
        <option value="">
            Select State / Province / Region
        </option>
    `;

    states
        .slice()
        .sort(
            (a, b) =>
                a.name.localeCompare(
                    b.name
                )
        )
        .forEach(
            state => {

                const option =
                    document.createElement(
                        "option"
                    );

                option.value =
                    state.name;

                option.textContent =
                    state.name;

                option.dataset.apiName =
                    state.apiName;

                option.dataset.stateCode =
                    state.stateCode;

                select.appendChild(
                    option
                );

            }
        );

    select.disabled =
        false;

    const normalizedProvince =
        String(
            selectedProvince || ""
        )
            .trim()
            .toUpperCase();

    const selectedState =
        states.find(
            state =>
                state.name ===
                normalizedProvince ||
                state.stateCode ===
                normalizedProvince
        );

    if (
        selectedState
    ) {

        select.value =
            selectedState.name;

        await loadInternationalCitiesByState(
            apiCountryName,
            selectedState.apiName,
            selectedCity
        );

    }

}

/* =========================================================
   INTERNATIONAL CITIES BY STATE
========================================================= */

async function loadInternationalCitiesByState(
    apiCountryName,
    apiStateName,
    selectedCity = ""
) {

    const cacheKey =
        `citiesByState:${normalizeText(
            apiCountryName
        )}:${normalizeText(
            apiStateName
        )}`;

    let cities =
        getCachedWorldAddressReference(
            cacheKey
        );

    if (
        !Array.isArray(cities)
    ) {

        try {

            cities =
                await fetchCountriesNowCities(
                    `${WORLD_ADDRESS_API_BASE}/state/cities`,
                    {
                        country:
                            apiCountryName,

                        state:
                            apiStateName
                    }
                );

            cacheWorldAddressReference(
                cacheKey,
                cities
            );

        } catch (error) {

            console.error(
                "Unable to load international cities:",
                error
            );

            showNotification(
                "City Reference Unavailable",
                "Unable to load cities for the selected State / Province / Region.",
                "error"
            );

            resetInternationalCityDropdown();

            return;

        }

    }

    populateInternationalCityDropdown(
        cities,
        selectedCity
    );

}

/* =========================================================
   INTERNATIONAL CITIES BY COUNTRY
========================================================= */

async function loadInternationalCitiesByCountry(
    apiCountryName,
    selectedCity = ""
) {

    const cacheKey =
        `citiesByCountry:${normalizeText(
            apiCountryName
        )}`;

    let cities =
        getCachedWorldAddressReference(
            cacheKey
        );

    if (
        !Array.isArray(cities)
    ) {

        try {

            cities =
                await fetchCountriesNowCities(
                    `${WORLD_ADDRESS_API_BASE}/cities`,
                    {
                        country:
                            apiCountryName
                    }
                );

            cacheWorldAddressReference(
                cacheKey,
                cities
            );

        } catch (error) {

            console.error(
                "Unable to load international cities:",
                error
            );

            showNotification(
                "City Reference Unavailable",
                "Unable to load cities for the selected country.",
                "error"
            );

            resetInternationalCityDropdown();

            return;

        }

    }

    populateInternationalCityDropdown(
        cities,
        selectedCity
    );

}

async function fetchCountriesNowCities(
    url,
    body
) {

    return AlumniAddressApis.international.fetchCities(url, body);

}

function populateInternationalCityDropdown(
    cities,
    selectedCity = ""
) {

    const select =
        document.getElementById(
            "alumniInternationalCity"
        );

    if (!select)
        return;

    select.innerHTML = `
        <option value="">
            Select City
        </option>
    `;

    (
        Array.isArray(cities)
            ? cities
            : []
    )
        .forEach(
            city => {

                const option =
                    document.createElement(
                        "option"
                    );

                option.value =
                    String(city)
                        .trim()
                        .toUpperCase();

                option.textContent =
                    option.value;

                select.appendChild(
                    option
                );

            }
        );

    select.disabled =
        false;

    const normalizedCity =
        String(
            selectedCity || ""
        )
            .trim()
            .toUpperCase();

    if (
        normalizedCity &&
        Array.from(
            select.options
        )
            .some(
                option =>
                    option.value ===
                    normalizedCity
            )
    ) {

        select.value =
            normalizedCity;

    }

}

/* =========================================================
   WORLD ADDRESS CACHE
========================================================= */

function getCachedWorldAddressReference(
    key
) {

    return AlumniAddressCache.readWorld(key);

}

function cacheWorldAddressReference(
    key,
    value
) {

    try {
        AlumniAddressCache.writeWorld(key, value);
    } catch (error) {
        console.warn(
            "Unable to cache international address reference:",
            error
        );
    }

}

/* =========================================================
   ADDRESS DROPDOWN RESET HELPERS
========================================================= */

function resetPhilippineAddressDropdowns() {

    resetAlumniProvinceDropdown();

    resetAlumniMunicipalityDropdown();

    resetAlumniBarangayDropdown();

}

function resetAlumniProvinceDropdown() {

    const select =
        document.getElementById(
            "alumniProvince"
        );

    if (!select)
        return;

    select.innerHTML = `
        <option value="">
            Select Province
        </option>
    `;

    select.value =
        "";

    select.disabled =
        false;

}

function resetAlumniMunicipalityDropdown() {

    const select =
        document.getElementById(
            "alumniMunicipality"
        );

    if (!select)
        return;

    select.innerHTML = `
        <option value="">
            Select City / Municipality
        </option>
    `;

    select.value =
        "";

    select.disabled =
        true;

}

function resetAlumniBarangayDropdown() {

    const select =
        document.getElementById(
            "alumniBarangay"
        );

    if (!select)
        return;

    select.innerHTML = `
        <option value="">
            Select Barangay
        </option>
    `;

    select.value =
        "";

    select.disabled =
        true;

}

function resetInternationalCountryDropdown() {

    const select =
        document.getElementById(
            "alumniInternationalCountry"
        );

    if (!select)
        return;

    select.innerHTML = `
        <option value="">
            Select Country
        </option>
    `;

    select.value =
        "";

    select.disabled =
        false;

}

function resetInternationalProvinceDropdown() {

    const select =
        document.getElementById(
            "alumniInternationalProvince"
        );

    if (!select)
        return;

    select.innerHTML = `
        <option value="">
            Select State / Province / Region
        </option>
    `;

    select.value =
        "";

    select.disabled =
        true;

}

function resetInternationalCityDropdown() {

    const select =
        document.getElementById(
            "alumniInternationalCity"
        );

    if (!select)
        return;

    select.innerHTML = `
        <option value="">
            Select City
        </option>
    `;

    select.value =
        "";

    select.disabled =
        true;

}

function clearInternationalAddressFields() {

    resetInternationalCountryDropdown();

    resetInternationalProvinceDropdown();

    resetInternationalCityDropdown();

    setInputValue(
        "alumniInternationalPostalCode",
        ""
    );

    setInputValue(
        "alumniInternationalAddress",
        ""
    );

}

/* =========================================================
   CONTACT NUMBER
   DIGITS ONLY / MAXIMUM 11 CHARACTERS WHILE TYPING
========================================================= */

/* =========================================================
   UPPERCASE PERSONAL-INFORMATION INPUTS
========================================================= */

/* =========================================================
   UPPERCASE VALUE HELPER
========================================================= */

function getUppercaseInputValue(
    elementId
) {

    return (
        document.getElementById(
            elementId
        )?.value || ""
    )
        .trim()
        .toUpperCase();

}

/* =========================================================
   INDIVIDUAL ALUMNI RECORD FILTERS
========================================================= */

function initializeIndividualEmployabilityFilters() {

    [
        "alumniEmployabilitySearch",
        "alumniEmployabilityYearFilter",
        "alumniEmployabilityProgramFilter",
        "alumniEmployabilityStatusFilter"
    ]
        .forEach(id => {

            const element =
                document.getElementById(id);

            if (!element)
                return;

            element.addEventListener(
                "input",
                populateCoordinatorAlumniEmployabilityRecords
            );

            element.addEventListener(
                "change",
                populateCoordinatorAlumniEmployabilityRecords
            );

        });

}

function initializeHeadIndividualEmployabilityFilters() {

    [
        "headAlumniEmployabilitySearch",
        "headAlumniEmployabilityYearFilter",
        "headAlumniEmployabilityUnitFilter",
        "headAlumniEmployabilityProgramFilter",
        "headAlumniEmploymentStatusFilter"
    ]
        .forEach(id => {

            const element =
                document.getElementById(id);

            if (!element)
                return;

            element.addEventListener(
                "input",
                () => {

                    if (
                        id ===
                        "headAlumniEmployabilityUnitFilter"
                    ) {

                        populateHeadEmployabilityProgramFilter();

                    }

                    populateHeadAlumniEmployabilityRecords();

                }
            );

            element.addEventListener(
                "change",
                () => {

                    if (
                        id ===
                        "headAlumniEmployabilityUnitFilter"
                    ) {

                        populateHeadEmployabilityProgramFilter();

                    }

                    populateHeadAlumniEmployabilityRecords();

                }
            );

        });

}

/* =========================================================
   COORDINATOR INDIVIDUAL ALUMNI TABLE
========================================================= */

function populateCoordinatorAlumniEmployabilityRecords() {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const tbody =
        document.getElementById(
            "alumniEmployabilityRecordsTable"
        );

    if (!tbody)
        return;

    const search =
        normalizeText(
            document.getElementById(
                "alumniEmployabilitySearch"
            )?.value || ""
        );

    const year =
        document.getElementById(
            "alumniEmployabilityYearFilter"
        )?.value || "";

    const program =
        document.getElementById(
            "alumniEmployabilityProgramFilter"
        )?.value || "";

    const status =
        document.getElementById(
            "alumniEmployabilityStatusFilter"
        )?.value || "";

    let records =
        alumniEmployabilityRecords.filter(
            record =>
                record.deliveryUnit ===
                currentUser.deliveryUnit
        );

    if (search) {

        records =
            records.filter(
                record =>
                    normalizeText(
                        [
                            record.fullName,
                            record.lastName,
                            record.firstName,
                            record.middleName,
                            record.suffix,
                            record.studentNumber,
                            record.contactNumber,
                            record.emailAddress,
                            record.presentAddress,
                            record.province,
                            record.municipality,
                            record.barangay,
                            record.purok,
                            record.program,
                            record.employmentStatus,
                            record.employmentSector,
                            record.companyAgency,
                            record.businessName,
                            record.jobPosition,
                            record.remarks
                        ].join(" ")
                    )
                        .includes(
                            search
                        )
            );

    }

    if (year) {

        records =
            records.filter(
                record =>
                    String(record.year) ===
                    String(year)
            );

    }

    if (program) {

        records =
            records.filter(
                record =>
                    record.program ===
                    program
            );

    }

    if (status) {

        records =
            records.filter(
                record =>
                    record.employmentStatus ===
                    status
            );

    }

    records.sort(
        compareAlumniRecords
    );

    tbody.innerHTML =
        "";

    if (
        records.length === 0
    ) {

        tbody.innerHTML = `
            <tr>
                <td
                    colspan="10"
                    class="empty-state"
                >
                    No individual alumni employability records found.
                </td>
            </tr>
        `;

        return;

    }

    records.forEach(record => {

        const organization =
            record.employmentStatus === "Self-Employed"

                ? record.businessName ||
                record.businessNature ||
                "—"

                : record.companyAgency ||
                "—";

        const position =
            record.employmentStatus === "Self-Employed"

                ? record.businessNature ||
                "—"

                : record.jobPosition ||
                "—";

        tbody.innerHTML += `

<tr>

<td>
                    <strong>
                        ${escapeHTML(
            record.fullName
        )}
                    </strong>
                </td>

<td>
                    ${escapeHTML(
            record.year
        )}
                </td>

<td>
                    ${escapeHTML(
            record.program
        )}
                </td>

<td>
                    ${renderEmploymentStatusBadge(
            record.employmentStatus
        )}
                </td>

<td>
                    ${escapeHTML(
            record.employmentSector ||
            (
                record.employmentStatus ===
                    "Self-Employed"
                    ? "Self-Employed"
                    : "—"
            )
        )}
                </td>

<td>
                    ${escapeHTML(
            organization
        )}
                </td>

<td>
                    ${escapeHTML(
            position
        )}
                </td>

<td>
                    ${escapeHTML(
            record.employmentRelatedDegree ||
            "—"
        )}
                </td>

<td>
                    ${escapeHTML(
            record.remarks ||
            "—"
        )}
                </td>

<td>

<div class="alumni-record-actions">

<button
                            type="button"
                            class="btn btn-outline btn-sm"
                            data-edit-alumni-record="${escapeHTML(
            record.id
        )}"
                        >
                            <i class="fa-solid fa-pen"></i>
                            Edit
                        </button>

<button
                            type="button"
                            class="btn btn-outline btn-sm"
                            data-delete-alumni-record="${escapeHTML(
            record.id
        )}"
                        >
                            <i class="fa-solid fa-trash"></i>
                            Delete
                        </button>

</div>

</td>

</tr>

`;

    });

}

/* =========================================================
   INDIVIDUAL RECORD EDIT / DELETE
========================================================= */

function initializeIndividualRecordActions() {

    document.addEventListener(
        "click",
        event => {

            const editButton =
                event.target.closest(
                    "[data-edit-alumni-record]"
                );

            if (editButton) {

                editIndividualAlumniEmployabilityRecord(
                    editButton.dataset.editAlumniRecord
                );

                return;

            }

            const deleteButton =
                event.target.closest(
                    "[data-delete-alumni-record]"
                );

            if (deleteButton) {

                deleteIndividualAlumniEmployabilityRecord(
                    deleteButton.dataset.deleteAlumniRecord
                );

            }

        }
    );

}

async function editIndividualAlumniEmployabilityRecord(
    recordId
) {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const record =
        alumniEmployabilityRecords.find(
            item =>
                item.id ===
                recordId &&

                item.deliveryUnit ===
                currentUser.deliveryUnit
        );

    if (!record)
        return;

    editingAlumniEmployabilityId =
        record.id;

    showEmployabilityTab(
        "add-record"
    );

    /* =====================================================
           PERSONAL INFORMATION
        ===================================================== */

    setInputValue(
        "alumniLastName",
        record.lastName || ""
    );

    setInputValue(
        "alumniFirstName",
        record.firstName || ""
    );

    setInputValue(
        "alumniMiddleName",
        record.middleName || ""
    );

    setInputValue(
        "alumniSuffix",
        record.suffix || ""
    );

    setSelectValue(
        "alumniSex",
        record.sex || ""
    );

    setInputValue(
        "alumniDateOfBirth",
        record.dateOfBirth || ""
    );

    setSelectValue(
        "alumniCivilStatus",
        record.civilStatus || ""
    );

    setInputValue(
        "alumniStudentNumber",
        record.studentNumber || ""
    );

    setInputValue(
        "alumniContactNumber",
        record.contactNumber || ""
    );

    setInputValue(
        "alumniEmailAddress",
        record.emailAddress || ""
    );

    /* =====================================================
           ADDRESS
        ===================================================== */

    const recordAddressType =
        record.addressType ||
        (
            record.country &&
                normalizeText(
                    record.country
                ) !== "philippines"

                ? "INTERNATIONAL"

                : "PHILIPPINES"
        );

    setSelectValue(
        "alumniCountry",
        recordAddressType ===
            "INTERNATIONAL"
            ? "OTHER"
            : "PHILIPPINES"
    );

    toggleAlumniAddressMode();

    if (
        recordAddressType ===
        "PHILIPPINES"
    ) {

        await loadPhilippineProvinces(
            record.province || "",
            record.municipality || "",
            record.barangay || ""
        );

        setInputValue(
            "alumniPurok",
            record.purok || ""
        );

        setInputValue(
            "alumniHouseNumber",
            record.houseNumber || ""
        );

    } else {

        await loadInternationalCountries(
            record.internationalCountry ||
            record.country ||
            "",

            record.internationalProvince ||
            record.province ||
            "",

            record.internationalCity ||
            record.municipality ||
            ""
        );

        setInputValue(
            "alumniInternationalPostalCode",
            record.internationalPostalCode ||
            ""
        );

        setInputValue(
            "alumniInternationalAddress",
            record.internationalAddress ||
            ""
        );

    }

    /* =====================================================
           ACADEMIC INFORMATION
        ===================================================== */

    setInputValue(
        "alumniBatchYear",
        record.year
    );

    setSelectValue(
        "alumniProgram",
        record.program
    );

    /* =====================================================
           EMPLOYMENT INFORMATION
        ===================================================== */

    setSelectValue(
        "alumniEmploymentStatus",
        record.employmentStatus
    );

    updateAlumniEmploymentConditionalFields();

    setSelectValue(
        "alumniEmploymentSector",
        record.employmentSector
    );

    setSelectValue(
        "alumniEmploymentRelatedDegree",
        record.employmentStatus ===
            "Employed"

            ? record.employmentRelatedDegree

            : ""
    );

    setInputValue(
        "alumniCompanyAgency",
        record.companyAgency
    );

    setInputValue(
        "alumniJobPosition",
        record.jobPosition
    );

    setInputValue(
        "alumniBusinessName",
        record.businessName
    );

    setInputValue(
        "alumniBusinessNature",
        record.businessNature
    );

    setSelectValue(
        "alumniSelfEmploymentRelatedDegree",
        record.employmentStatus ===
            "Self-Employed"

            ? record.employmentRelatedDegree

            : ""
    );

    setInputValue(
        "alumniOtherStatus",
        record.otherStatus
    );

    setInputValue(
        "alumniEmployabilityRemarks",
        record.remarks
    );

    showNotification(
        "Editing Alumni Record",
        `You are editing ${record.fullName}'s record.`,
        "success"
    );

}

function deleteIndividualAlumniEmployabilityRecord(
    recordId
) {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const record =
        alumniEmployabilityRecords.find(
            item =>
                item.id ===
                recordId &&
                item.deliveryUnit ===
                currentUser.deliveryUnit
        );

    if (!record)
        return;

    const confirmed =
        window.confirm(
            `Delete the employability record of ${record.fullName}?`
        );

    if (!confirmed)
        return;

    alumniEmployabilityRecords =
        alumniEmployabilityRecords.filter(
            item =>
                item.id !==
                recordId
        );

    saveData();

    populateIndividualEmployabilityYears();

    populateCoordinatorAlumniEmployabilityRecords();

    populateSummaryYearOptions();

    updateComputedEmployabilitySummary();

    populateHeadEmployabilityFilterOptions();

    showNotification(
        "Record Deleted",
        `${record.fullName}'s employability record was deleted.`,
        "success"
    );

}

/* =========================================================
   COORDINATOR FILTER OPTIONS
========================================================= */

/* =========================================================
   SUMMARY CONTROLS
========================================================= */
function initializeEmployabilitySummaryControls() {

    [
        "employabilityYear",
        "employabilityProgram"
    ]
        .forEach(id => {

            document
                .getElementById(id)
                ?.addEventListener(
                    "change",
                    () => {

                        loadSavedProgramGraduateTotal();

                        updateComputedEmployabilitySummary();

                    }
                );

        });


    document
        .getElementById(
            "totalGraduates"
        )
        ?.addEventListener(
            "input",
            updateGraduateResponseSummary
        );


    document
        .getElementById(
            "saveTotalGraduatesBtn"
        )
        ?.addEventListener(
            "click",
            saveProgramGraduateTotal
        );


    document
        .getElementById(
            "refreshEmployabilitySummary"
        )
        ?.addEventListener(
            "click",
            () => {

                populateSummaryYearOptions();

                loadSavedProgramGraduateTotal();

                updateComputedEmployabilitySummary();

            }
        );

}

function getProgramGraduateTotals() {

    try {

        const saved =
            localStorage.getItem(
                "alumniProgramGraduateTotals"
            );

        return saved
            ? JSON.parse(saved)
            : {};

    } catch (error) {

        console.error(
            "Unable to read program graduate totals:",
            error
        );

        return {};

    }

}


function getProgramGraduateTotalKey(
    deliveryUnit,
    program,
    year
) {

    return [
        deliveryUnit,
        program,
        year
    ].join("|||");

}

function loadSavedProgramGraduateTotal() {

    if (
        !currentUser ||
        currentUser.role !== "coordinator"
    ) {

        return;

    }

    const year =
        document.getElementById(
            "employabilityYear"
        )?.value || "";

    const program =
        document.getElementById(
            "employabilityProgram"
        )?.value || "";

    const input =
        document.getElementById(
            "totalGraduates"
        );

    const button =
        document.getElementById(
            "saveTotalGraduatesBtn"
        );

    if (
        !year ||
        !program
    ) {

        setInputValue(
            "totalGraduates",
            0
        );

        if (input) {
            input.readOnly = false;
        }

        if (button) {
            button.innerHTML = `
                <i class="fa-solid fa-floppy-disk"></i>
                Save Total Graduates
            `;
        }

        updateGraduateResponseSummary();

        return;

    }

    const totals =
        getProgramGraduateTotals();

    const key =
        getProgramGraduateTotalKey(
            currentUser.deliveryUnit,
            program,
            year
        );

    const hasSavedTotal =
        Object.prototype.hasOwnProperty.call(
            totals,
            key
        );

    const savedTotal =
        hasSavedTotal
            ? Number(totals[key]) || 0
            : 0;

    setInputValue(
        "totalGraduates",
        savedTotal
    );

    if (input) {
        input.readOnly =
            hasSavedTotal;
    }

    if (button) {

        button.innerHTML =
            hasSavedTotal
                ? `
                    <i class="fa-solid fa-pen"></i>
                    Edit Total Graduates
                  `
                : `
                    <i class="fa-solid fa-floppy-disk"></i>
                    Save Total Graduates
                  `;

    }

    updateGraduateResponseSummary();

}
function saveProgramGraduateTotal() {

    if (
        !currentUser ||
        currentUser.role !== "coordinator"
    ) {

        return;

    }

    const year =
        document.getElementById(
            "employabilityYear"
        )?.value || "";

    const program =
        document.getElementById(
            "employabilityProgram"
        )?.value || "";

    const input =
        document.getElementById(
            "totalGraduates"
        );

    const button =
        document.getElementById(
            "saveTotalGraduatesBtn"
        );

    if (
        !year ||
        !program
    ) {

        return showNotification(
            "Selection Required",
            "Select a reporting year / batch and program before saving the total number of graduates.",
            "error"
        );

    }

    /*
        IF ALREADY SAVED:
        BUTTON BECOMES EDIT BUTTON
    */

    if (
        input &&
        input.readOnly
    ) {

        input.readOnly =
            false;

        input.focus();

        if (button) {
            button.innerHTML = `
                <i class="fa-solid fa-floppy-disk"></i>
                Save Total Graduates
            `;
        }

        return;

    }

    const totalGraduates =
        Number(
            input?.value
        );

    const alumniResponses =
        Number(
            document.getElementById(
                "numberGraduates"
            )?.value
        ) || 0;

    if (
        !Number.isInteger(
            totalGraduates
        ) ||
        totalGraduates < 0
    ) {

        return showNotification(
            "Invalid Total Graduates",
            "Enter a valid whole number for the total number of graduates.",
            "error"
        );

    }

    if (
        totalGraduates <
        alumniResponses
    ) {

        return showNotification(
            "Invalid Total Graduates",
            "Total graduates cannot be lower than the number of alumni responses.",
            "error"
        );

    }

    const totals =
        getProgramGraduateTotals();

    const key =
        getProgramGraduateTotalKey(
            currentUser.deliveryUnit,
            program,
            year
        );

    totals[key] =
        totalGraduates;

    localStorage.setItem(
        "alumniProgramGraduateTotals",
        JSON.stringify(
            totals
        )
    );

    if (input) {
        input.readOnly =
            true;
    }

    if (button) {
        button.innerHTML = `
            <i class="fa-solid fa-pen"></i>
            Edit Total Graduates
        `;
    }

    updateGraduateResponseSummary();

    window.AlumniReport?.saveTotal(currentUser.deliveryUnit, program, year, totalGraduates);

    showNotification(
        "Total Graduates Saved",
        `${program} — ${year}: ${totalGraduates} graduate(s) saved.`,
        "success"
    );

}
function updateGraduateResponseSummary() {

    const totalGraduates =
        Math.max(
            0,
            Number(
                document.getElementById(
                    "totalGraduates"
                )?.value
            ) || 0
        );

    const alumniResponses =
        Math.max(
            0,
            Number(
                document.getElementById(
                    "numberGraduates"
                )?.value
            ) || 0
        );

    const employed =
        Math.max(
            0,
            Number(
                document.getElementById(
                    "employed"
                )?.value
            ) || 0
        );

    const selfEmployed =
        Math.max(
            0,
            Number(
                document.getElementById(
                    "selfEmployed"
                )?.value
            ) || 0
        );


    const notResponded =
        Math.max(
            totalGraduates -
            alumniResponses,
            0
        );


    const employabilityRate =
        calculateEmployabilityRate(
            totalGraduates,
            employed + selfEmployed
        );


    setInputValue(
        "notResponded",
        notResponded
    );

    setInputValue(
        "employabilityRate",
        employabilityRate.toFixed(2)
    );

    setText(
        "calculatedEmployabilityRate",
        `${employabilityRate.toFixed(2)}%`
    );

}
function populateSummaryYearOptions() {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    // Every batch can be chosen, so graduates can be entered before any alumni answers.
    const latest = new Date().getFullYear() + 1;
    const everyYear = Array.from({ length: latest - 1989 }, (_, i) => latest - i);

    const years =
        [...new Set(
            alumniEmployabilityRecords
                .filter(
                    record =>
                        record.deliveryUnit ===
                        currentUser.deliveryUnit
                )
                .map(
                    record =>
                        Number(
                            record.year
                        )
                )
                .filter(
                    Number.isFinite
                )
        )]
            .sort(
                (a, b) =>
                    b - a
            );

    const choices = [...new Set([...years, ...everyYear])].sort((x, y) => y - x);

    populateYearSelect(
        "employabilityYear",
        choices,
        "Select Reporting Year / Batch"
    );

}

/* =========================================================
   COMPUTED PROGRAM SUMMARY
========================================================= */

function getProgramEmployabilitySummary(
    deliveryUnit,
    program,
    year
) {
    return tallyEmployability(
        alumniEmployabilityRecords.filter(
            record =>
                record.deliveryUnit === deliveryUnit &&
                record.program === program &&
                Number(record.year) === Number(year)
        )
    );
}


/* Used by the Computed Employability Data form and by the PDF report, so both show the same numbers. */
function tallyEmployability(records) {
    const summary = {
        numberGraduates: records.length, employed: 0, selfEmployed: 0, furtherStudies: 0,
        seekingEmployment: 0, notSeekingEmployment: 0, otherEmploymentStatusCount: 0,
        employmentRelatedDegree: 0, publicEmployed: 0, privateEmployed: 0, employabilityRate: 0
    };
    const columns = {
        "Employed": "employed", "Self-Employed": "selfEmployed", "Further Studies": "furtherStudies",
        "Seeking Employment": "seekingEmployment", "Not Seeking Employment": "notSeekingEmployment",
        "Others": "otherEmploymentStatusCount"
    };
    records.forEach(record => {
        const column = columns[record.employmentStatus];
        if (column) summary[column] += 1;
        if (record.employmentStatus === "Employed") {
            if (record.employmentSector === "Public / Government") summary.publicEmployed += 1;
            if (record.employmentSector === "Private") summary.privateEmployed += 1;
        }
        if ((column === "employed" || column === "selfEmployed") && record.employmentRelatedDegree === "Yes") {
            summary.employmentRelatedDegree += 1;
        }
    });
    summary.employabilityRate = calculateEmployabilityRate(
        summary.numberGraduates, summary.employed + summary.selfEmployed);
    return summary;
}


function getDeliveryUnitEmployabilitySummary(
    deliveryUnit,
    year
) {

    const records =
        alumniEmployabilityRecords.filter(
            record =>
                record.deliveryUnit ===
                deliveryUnit &&

                Number(record.year) ===
                Number(year)
        );

    const summary = {

        numberGraduates:
            records.length,

        employed:
            0,

        selfEmployed:
            0,

        furtherStudies:
            0,

        seekingEmployment:
            0,

        notSeekingEmployment:
            0,

        otherEmploymentStatusCount:
            0,

        employmentRelatedDegree:
            0,

        publicEmployed:
            0,

        privateEmployed:
            0,

        employabilityRate:
            0

    };

    records.forEach(record => {

        if (
            record.employmentStatus ===
            "Employed"
        ) {

            summary.employed +=
                1;

            if (
                record.employmentSector ===
                "Public / Government"
            ) {

                summary.publicEmployed +=
                    1;

            }

            if (
                record.employmentSector ===
                "Private"
            ) {

                summary.privateEmployed +=
                    1;

            }

        }

        if (
            record.employmentStatus ===
            "Self-Employed"
        ) {

            summary.selfEmployed +=
                1;

        }

        if (
            record.employmentStatus ===
            "Further Studies"
        ) {

            summary.furtherStudies +=
                1;

        }

        if (
            record.employmentStatus ===
            "Seeking Employment"
        ) {

            summary.seekingEmployment +=
                1;

        }

        if (
            record.employmentStatus ===
            "Not Seeking Employment"
        ) {

            summary.notSeekingEmployment +=
                1;

        }

        if (
            record.employmentStatus ===
            "Others"
        ) {

            summary.otherEmploymentStatusCount +=
                1;

        }

        if (
            (
                record.employmentStatus ===
                "Employed" ||

                record.employmentStatus ===
                "Self-Employed"
            ) &&

            record.employmentRelatedDegree ===
            "Yes"
        ) {

            summary.employmentRelatedDegree +=
                1;

        }

    });

    summary.employabilityRate =
        calculateEmployabilityRate(
            summary.numberGraduates,
            summary.employed +
            summary.selfEmployed
        );

    return summary;

}

/* =========================================================
   EMPLOYABILITY RATE
========================================================= */

function calculateEmployabilityRate(
    graduates,
    employedOrWorking
) {

    const total =
        Number(graduates) || 0;

    const working =
        Number(employedOrWorking) || 0;

    if (total <= 0)
        return 0;

    return (
        working /
        total *
        100
    );

}

function updateEmployabilityRate() {

    updateComputedEmployabilitySummary();

}

function updateComputedEmployabilitySummary() {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const year =
        document.getElementById(
            "employabilityYear"
        )?.value || "";

    const program =
        document.getElementById(
            "employabilityProgram"
        )?.value || "";

    const emptySummary = {

        numberGraduates: 0,
        employed: 0,
        selfEmployed: 0,
        furtherStudies: 0,
        seekingEmployment: 0,
        notSeekingEmployment: 0,
        otherEmploymentStatusCount: 0,
        employmentRelatedDegree: 0,
        publicEmployed: 0,
        privateEmployed: 0,
        employabilityRate: 0

    };

    const summary =
        year && program

            ? getProgramEmployabilitySummary(
                currentUser.deliveryUnit,
                program,
                year
            )

            : emptySummary;

    setInputValue(
        "numberGraduates",
        summary.numberGraduates
    );

   const graduateTotals =
    getProgramGraduateTotals();

const graduateTotalKey =
    getProgramGraduateTotalKey(
        currentUser.deliveryUnit,
        program,
        year
    );

const totalGraduates =
    Number(
        graduateTotals[
            graduateTotalKey
        ]
    ) || 0;

setInputValue(
    "totalGraduates",
    totalGraduates
);

const notResponded =
    Math.max(
        totalGraduates -
        summary.numberGraduates,
        0
    );

setInputValue(
    "notResponded",
    notResponded
);

summary.employabilityRate =
    calculateEmployabilityRate(
        totalGraduates,
        summary.employed +
        summary.selfEmployed
    );

    setInputValue(
        "employed",
        summary.employed
    );

    setInputValue(
        "selfEmployed",
        summary.selfEmployed
    );

    setInputValue(
        "furtherStudies",
        summary.furtherStudies
    );

    setInputValue(
        "seekingEmployment",
        summary.seekingEmployment
    );

    setInputValue(
        "employmentRelatedDegree",
        summary.employmentRelatedDegree
    );

    setInputValue(
        "publicEmployed",
        summary.publicEmployed
    );

    setInputValue(
        "privateEmployed",
        summary.privateEmployed
    );

    setInputValue(
        "notSeekingEmployment",
        summary.notSeekingEmployment
    );

    setInputValue(
        "otherEmploymentStatusCount",
        summary.otherEmploymentStatusCount
    );

    setInputValue(
        "employabilityRate",
        summary.employabilityRate.toFixed(
            2
        )
    );

    setText(
        "calculatedEmployabilityRate",
        `${summary.employabilityRate.toFixed(2)}%`
    );

    const finalized =
        submissions.find(
            item =>
                item.type ===
                "Employability" &&

                item.deliveryUnit ===
                currentUser.deliveryUnit &&

                item.program ===
                program &&

                String(item.year) ===
                String(year)
        );

    if (finalized) {

        setInputValue(
            "employabilityRemarks",
            finalized.remarks || ""
        );

    }

}

/* =========================================================
   FINALIZE PROGRAM EMPLOYABILITY SUMMARY
========================================================= */

function handleEmployabilitySubmission(
    event
) {

    event.preventDefault();

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const year =
        Number(
            document.getElementById(
                "employabilityYear"
            )?.value
        );

    const program =
        document.getElementById(
            "employabilityProgram"
        )?.value || "";

    if (
        !Number.isInteger(year) ||
        !program
    ) {

        return showNotification(
            "Summary Selection Required",
            "Select a reporting year / batch and Program / Course before finalizing the summary.",
            "error"
        );

    }

    const unit =
        getDeliveryUnit(
            currentUser.deliveryUnit
        );

    if (
        !unit ||
        !unit.programs.includes(
            program
        )
    ) {

        return showNotification(
            "Invalid Program",
            "The selected program does not belong to your assigned Delivery Unit.",
            "error"
        );

    }

    const summary =
        getProgramEmployabilitySummary(
            currentUser.deliveryUnit,
            program,
            year
        );

    if (
        summary.numberGraduates ===
        0
    ) {

        return showNotification(
            "No Alumni Records",
            "Add at least one individual alumni record for this program and batch before finalizing the summary.",
            "error"
        );

    }

    const remarks =
        document.getElementById(
            "employabilityRemarks"
        )?.value.trim() || "";

    const now =
        new Date()
            .toISOString();

    let submission =
        submissions.find(
            item =>
                item.type ===
                "Employability" &&

                item.deliveryUnit ===
                currentUser.deliveryUnit &&

                item.program ===
                program &&

                Number(item.year) ===
                year
        );

    if (submission) {

        Object.assign(
            submission,
            {

                reportLevel:
                    "Program",

                source:
                    "Individual Alumni Records",

                numberGraduates:
                    summary.numberGraduates,

                employed:
                    summary.employed,

                selfEmployed:
                    summary.selfEmployed,

                furtherStudies:
                    summary.furtherStudies,

                seekingEmployment:
                    summary.seekingEmployment,

                notSeekingEmployment:
                    summary.notSeekingEmployment,

                otherEmploymentStatusCount:
                    summary.otherEmploymentStatusCount,

                employmentRelatedDegree:
                    summary.employmentRelatedDegree,

                publicEmployed:
                    summary.publicEmployed,

                privateEmployed:
                    summary.privateEmployed,

                employabilityRate:
                    Number(
                        summary.employabilityRate.toFixed(
                            2
                        )
                    ),

                remarks,

                submittedBy:
                    currentUser.name,

                username:
                    currentUser.username,

                dateSubmitted:
                    now,

                status:
                    "Submitted"

            }
        );

    } else {

        submission = {

            id:
                generateId(
                    "EMP"
                ),

            type:
                "Employability",

            reportLevel:
                "Program",

            source:
                "Individual Alumni Records",

            year,

            deliveryUnit:
                currentUser.deliveryUnit,

            program,

            submittedBy:
                currentUser.name,

            username:
                currentUser.username,

            dateSubmitted:
                now,

            ...summary,

            employabilityRate:
                Number(
                    summary.employabilityRate.toFixed(
                        2
                    )
                ),

            remarks,

            status:
                "Submitted"

        };

        submissions.push(
            submission
        );

    }

    const file =
        document.getElementById(
            "employabilityDocument"
        )?.files?.[0];

  if (file) {

    const existingDocument =
        documents.find(
            document =>
                document.submissionId ===
                submission.id
        );

    const documentRecord = {

        id:
            existingDocument?.id ||
            generateId(
                "DOC"
            ),

        submissionId:
            submission.id,

        documentName:
            file.name,

        type:
            "Employability",

        deliveryUnit:
            currentUser.deliveryUnit,

        program,

        submittedBy:
            currentUser.name,

        year,

        dateSubmitted:
            now,

        fileName:
            file.name,

        fileType:
            file.type,

        fileSize:
            file.size,

        fileData:
            existingDocument?.fileData ||
            "",

        status:
            "Submitted"

    };


    let savedDocument =
        documentRecord;


    if (existingDocument) {

        Object.assign(
            existingDocument,
            documentRecord
        );

        savedDocument =
            existingDocument;

    } else {

        documents.push(
            documentRecord
        );

    }


    const reader =
        new FileReader();


    reader.onload = () => {

        savedDocument.fileData =
            reader.result;

        saveData();

    };


    reader.onerror = () => {

        showNotification(
            "File Read Failed",
            "The uploaded document could not be saved.",
            "error"
        );

    };


    reader.readAsDataURL(
        file
    );

} 

saveData();

    populateFilterYears();

    populateCoordinatorHome();

    populateCoordinatorHistory();

    populateHeadEmployabilityFilterOptions();

    showNotification(
        "Program Summary Finalized",
        `${program} — ${year} has been finalized using ${summary.numberGraduates} individual alumni record(s).`,
        "success"
    );

}

/* =========================================================
   HEAD EMPLOYABILITY - AUTOMATIC PROGRAM SUMMARY
========================================================= */

function populateHeadEmployability() {

    const tbody =
        document.getElementById(
            "employabilityTable"
        );

    if (!tbody)
        return;

    populateHeadEmployabilityFilterOptions();

    const selectedYear =
        document.getElementById(
            "employabilityYearFilter"
        )?.value || "";

    const selectedUnit =
        document.getElementById(
            "employabilityUnitFilter"
        )?.value || "";

    const selectedProgram =
        document.getElementById(
            "employabilityProgramFilter"
        )?.value || "";

    const grouped =
        new Map();

    alumniEmployabilityRecords.forEach(
        record => {

            if (
                selectedYear &&
                String(record.year) !==
                String(selectedYear)
            ) {

                return;

            }

            if (
                selectedUnit &&
                record.deliveryUnit !==
                selectedUnit
            ) {

                return;

            }

            if (
                selectedProgram &&
                record.program !==
                selectedProgram
            ) {

                return;

            }

            const key =
                [
                    record.deliveryUnit,
                    record.program,
                    record.year
                ].join("|||");

            if (!grouped.has(key)) {

                grouped.set(
                    key,
                    {

                        deliveryUnit:
                            record.deliveryUnit,

                        program:
                            record.program,

                        year:
                            Number(
                                record.year
                            )

                    }
                );

            }

        }
    );

    // Batches whose graduates were entered by a coordinator, even with no answers yet.
    const graduateTotals = getProgramGraduateTotals();

    Object.keys(graduateTotals).forEach(key => {
        const [deliveryUnit, program, year] = key.split("|||");

        if (
            graduateTotals[key] && !grouped.has(key) &&
            (!selectedYear || year === String(selectedYear)) &&
            (!selectedUnit || deliveryUnit === selectedUnit) &&
            (!selectedProgram || program === selectedProgram)
        ) {
            grouped.set(key, { deliveryUnit, program, year: Number(year) });
        }
    });


    const summaries =
        [...grouped.values()]
            .sort(
                (a, b) => {

                    if (
                        b.year !==
                        a.year
                    ) {

                        return (
                            b.year -
                            a.year
                        );

                    }

                    const unitCompare =
                        a.deliveryUnit.localeCompare(
                            b.deliveryUnit
                        );

                    if (unitCompare !== 0) {

                        return unitCompare;

                    }

                    return a.program.localeCompare(
                        b.program
                    );

                }
            );

    tbody.innerHTML =
        "";

    if (
        summaries.length === 0
    ) {

        tbody.innerHTML = `
            <tr>
                <td
                    colspan="13"
                    class="empty-state"
                >
                    No individual alumni employability records found.
                </td>
            </tr>
        `;

        return;

    }

    summaries.forEach(item => {

        const summary =
            getProgramEmployabilitySummary(
                item.deliveryUnit,
                item.program,
                item.year
            );

        const graduates = Number(graduateTotals[
            getProgramGraduateTotalKey(item.deliveryUnit, item.program, item.year)
        ]) || 0;

        const rate = graduates
            ? `${calculateEmployabilityRate(graduates, summary.employed + summary.selfEmployed).toFixed(2)}%`
            : "-";


        const finalized =
            submissions.find(
                submission =>
                    submission.type ===
                    "Employability" &&

                    submission.deliveryUnit ===
                    item.deliveryUnit &&

                    submission.program ===
                    item.program &&

                    Number(submission.year) ===
                    Number(item.year)
            );

        tbody.innerHTML += `

<tr>

<td>
                    ${escapeHTML(
            item.year
        )}
                </td>

<td>
                    ${escapeHTML(
            item.deliveryUnit
        )}
                </td>

<td>
                    ${escapeHTML(
            item.program
        )}
                </td>

<td>
                    ${graduates || "Not set"}
                </td>

<td>
                    ${summary.employed}
                </td>

<td>
                    ${summary.selfEmployed}
                </td>

<td>
                    ${summary.furtherStudies}
                </td>

<td>
                    ${summary.seekingEmployment}
                </td>

<td>
                    ${summary.employmentRelatedDegree}
                </td>

<td>
                    ${summary.publicEmployed}
                </td>

<td>
                    ${summary.privateEmployed}
                </td>

<td>
                    ${rate}
                </td>

<td>

${finalized

                ? `
                                <span class="status-badge status-submitted">
                                    Finalized
                                </span>

${finalized.remarks
                    ? `<br><small>${escapeHTML(
                        finalized.remarks
                    )}</small>`
                    : ""
                }
                              `

                : `
                                <span class="status-badge status-partial">
                                    Live Summary
                                </span>
                              `
            }

</td>

</tr>

`;

    });

}

/* =========================================================
   HEAD INDIVIDUAL ALUMNI RECORDS
========================================================= */

function populateHeadAlumniEmployabilityRecords() {

    const tbody =
        document.getElementById(
            "headAlumniEmployabilityRecordsTable"
        );

    if (!tbody)
        return;

    populateHeadEmployabilityFilterOptions();

    const search =
        normalizeText(
            document.getElementById(
                "headAlumniEmployabilitySearch"
            )?.value || ""
        );

    const year =
        document.getElementById(
            "headAlumniEmployabilityYearFilter"
        )?.value || "";

    const unit =
        document.getElementById(
            "headAlumniEmployabilityUnitFilter"
        )?.value || "";

    const program =
        document.getElementById(
            "headAlumniEmployabilityProgramFilter"
        )?.value || "";

    const status =
        document.getElementById(
            "headAlumniEmploymentStatusFilter"
        )?.value || "";

    let records =
        [...alumniEmployabilityRecords];

    if (search) {

        records =
            records.filter(
                record =>
                    normalizeText(
                        [
                            record.fullName,
                            record.lastName,
                            record.firstName,
                            record.middleName,
                            record.suffix,
                            record.studentNumber,
                            record.contactNumber,
                            record.emailAddress,
                            record.presentAddress,
                            record.province,
                            record.municipality,
                            record.barangay,
                            record.purok,
                            record.deliveryUnit,
                            record.program,
                            record.employmentStatus,
                            record.employmentSector,
                            record.companyAgency,
                            record.businessName,
                            record.jobPosition,
                            record.remarks
                        ].join(" ")
                    )
                        .includes(
                            search
                        )
            );

    }

    if (year) {

        records =
            records.filter(
                record =>
                    String(record.year) ===
                    String(year)
            );

    }

    if (unit) {

        records =
            records.filter(
                record =>
                    record.deliveryUnit ===
                    unit
            );

    }

    if (program) {

        records =
            records.filter(
                record =>
                    record.program ===
                    program
            );

    }

    if (status) {

        records =
            records.filter(
                record =>
                    record.employmentStatus ===
                    status
            );

    }

    records.sort(
        compareAlumniRecords
    );

    tbody.innerHTML =
        "";

    if (
        records.length === 0
    ) {

        tbody.innerHTML = `
            <tr>
                <td
                    colspan="10"
                    class="empty-state"
                >
                    No individual alumni employability records found.
                </td>
            </tr>
        `;

        return;

    }

    records.forEach(record => {

        const organization =
            record.employmentStatus === "Self-Employed"

                ? record.businessName ||
                record.businessNature ||
                "—"

                : record.companyAgency ||
                "—";

        tbody.innerHTML += `

<tr>

<td>
                    <strong>
                        ${escapeHTML(
            record.fullName
        )}
                    </strong>
                </td>

<td>
                    ${escapeHTML(
            record.year
        )}
                </td>

<td>
                    ${escapeHTML(
            record.deliveryUnit
        )}
                </td>

<td>
                    ${escapeHTML(
            record.program
        )}
                </td>

<td>
                    ${renderEmploymentStatusBadge(
            record.employmentStatus
        )}
                </td>

<td>
                    ${escapeHTML(
            record.employmentSector ||
            (
                record.employmentStatus ===
                    "Self-Employed"
                    ? "Self-Employed"
                    : "—"
            )
        )}
                </td>

<td>
                    ${escapeHTML(
            organization
        )}
                </td>

<td>
                    ${escapeHTML(
            record.jobPosition ||
            record.businessNature ||
            "—"
        )}
                </td>

<td>
                    ${escapeHTML(
            record.employmentRelatedDegree ||
            "—"
        )}
                </td>

<td>
                    ${escapeHTML(
            record.remarks ||
            "—"
        )}
                </td>

</tr>

`;

    });

}

/* =========================================================
   HEAD EMPLOYABILITY FILTER OPTIONS
========================================================= */

function populateHeadEmployabilityFilterOptions() {

    populateHeadEmployabilityYearFilters();

    populateHeadEmployabilityUnitFilters();

    populateHeadEmployabilityProgramFilter();

    populateHeadSummaryProgramFilter();

}

function populateHeadEmployabilityYearFilters() {

    const years =
        [...new Set(
            alumniEmployabilityRecords
                .map(
                    record =>
                        Number(
                            record.year
                        )
                )
                .filter(
                    Number.isFinite
                )
        )]
            .sort(
                (a, b) =>
                    b - a
            );

    populateYearSelect(
        "headAlumniEmployabilityYearFilter",
        years,
        "All Years"
    );

}

function populateHeadEmployabilityUnitFilters() {

    const select =
        document.getElementById(
            "headAlumniEmployabilityUnitFilter"
        );

    if (!select)
        return;

    const previous =
        select.value;

    select.innerHTML =
        `<option value="">
            All Delivery Units
        </option>`;

    DELIVERY_UNITS.forEach(unit => {

        const option =
            document.createElement(
                "option"
            );

        option.value =
            unit.name;

        option.textContent =
            unit.name;

        select.appendChild(
            option
        );

    });

    if (
        Array.from(
            select.options
        )
            .some(
                option =>
                    option.value ===
                    previous
            )
    ) {

        select.value =
            previous;

    }

}

function populateHeadEmployabilityProgramFilter() {

    const select =
        document.getElementById(
            "headAlumniEmployabilityProgramFilter"
        );

    if (!select)
        return;

    const selectedUnit =
        document.getElementById(
            "headAlumniEmployabilityUnitFilter"
        )?.value || "";

    populateProgramSelectForUnit(
        select,
        selectedUnit,
        "All Programs / Courses"
    );

}

function populateHeadSummaryProgramFilter() {

    const select =
        document.getElementById(
            "employabilityProgramFilter"
        );

    if (!select)
        return;

    const selectedUnit =
        document.getElementById(
            "employabilityUnitFilter"
        )?.value || "";

    populateProgramSelectForUnit(
        select,
        selectedUnit,
        "All Programs / Courses"
    );

}

/* =========================================================
   FILTER INITIALIZATION - EXTENDED
========================================================= */

function initializeFilters() {

    [

        "monitoringYear",
        "monitoringDeliveryUnit",

        "engagementYearFilter",
        "engagementUnitFilter",
        "engagementNatureFilter",

        "employabilityYearFilter",
        "employabilityUnitFilter",
        "employabilityProgramFilter",

        "archiveSearch",
        "archiveYearFilter",
        "archiveTypeFilter",
        "archiveUnitFilter",

        "historyYearFilter",
        "historyTypeFilter"

    ]
        .forEach(id => {

            const element =
                document.getElementById(id);

            if (!element)
                return;

            element.addEventListener(
                "change",
                () => {

                    if (
                        id ===
                        "employabilityUnitFilter"
                    ) {

                        populateHeadSummaryProgramFilter();

                    }

                    refreshCurrentVisiblePage();

                }
            );

            if (
                element.tagName ===
                "INPUT"
            ) {

                element.addEventListener(
                    "input",
                    refreshCurrentVisiblePage
                );

            }

        });

    document
        .getElementById(
            "refreshMonitoring"
        )
        ?.addEventListener(
            "click",
            populateMonitoringMatrix
        );

    document
        .getElementById(
            "refreshHistory"
        )
        ?.addEventListener(
            "click",
            populateCoordinatorHistory
        );

}

/* =========================================================
   FILTER YEARS - EXTENDED
========================================================= */

function populateFilterYears() {

    const years =
        new Set();

    submissions.forEach(item => {

        if (item.year) {

            years.add(
                Number(
                    item.year
                )
            );

        }

    });

    alumniEmployabilityRecords.forEach(
        record => {

            if (record.year) {

                years.add(
                    Number(
                        record.year
                    )
                );

            }

        }
    );

    years.add(
        new Date()
            .getFullYear()
    );

    const sortedYears =
        [...years]
            .filter(
                Number.isFinite
            )
            .sort(
                (a, b) =>
                    b - a
            );

    [
        "monitoringYear",
        "engagementYearFilter",
        "employabilityYearFilter",
        "archiveYearFilter",
        "historyYearFilter"
    ]
        .forEach(id => {

            populateYearSelect(
                id,
                sortedYears,
                "All Years"
            );

        });

    populateIndividualEmployabilityYears();

    populateSummaryYearOptions();

    populateHeadEmployabilityYearFilters();

}

/* =========================================================
   RESET BUTTONS - EXTENDED
========================================================= */

function initializeResetButtons() {

    document
        .querySelectorAll(
            'button[type="reset"]'
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    setTimeout(
                        () => {

                            if (
                                currentUser?.role ===
                                "coordinator"
                            ) {

                                updateCoordinatorUnitDisplays();

                                populateEmployabilityPrograms();

                                populateEngagementPrograms();

                                populateSummaryYearOptions();

                                updateAlumniEmploymentConditionalFields();

                                updateComputedEmployabilitySummary();

                            }

                        },
                        0
                    );

                }
            );

        });

}

/* =========================================================
   HELPERS - EMPLOYABILITY
========================================================= */

function setRequired(
    elementId,
    required
) {

    AlumniDom.setRequired(
        elementId,
        required
    );

}

function setSelectValue(
    elementId,
    value
) {

    AlumniDom.setSelectValue(
        elementId,
        value
    );

}

function normalizeText(
    value
) {

    return AlumniFormatting.normalizeText(
        value
    );

}

function compareAlumniRecords(
    a,
    b
) {

    const yearDifference =
        Number(b.year || 0) -
        Number(a.year || 0);

    if (
        yearDifference !==
        0
    ) {

        return yearDifference;

    }

    const programDifference =
        String(
            a.program || ""
        )
            .localeCompare(
                String(
                    b.program || ""
                )
            );

    if (
        programDifference !==
        0
    ) {

        return programDifference;

    }

    return String(
        a.fullName || ""
    )
        .localeCompare(
            String(
                b.fullName || ""
            )
        );

}

function renderEmploymentStatusBadge(
    status
) {

    const classMap = {

        Employed:
            "status-employed",

        "Self-Employed":
            "status-self-employed",

        "Further Studies":
            "status-further-studies",

        "Seeking Employment":
            "status-seeking",

        "Not Seeking Employment":
            "status-not-seeking",

        Others:
            "status-other"

    };

    return `
        <span
            class="
                status-badge
                ${classMap[status] ||
        "status-other"
        }
            "
        >
            ${escapeHTML(
            status ||
            "—"
        )}
        </span>
    `;

}

function populateYearSelect(
    elementId,
    years,
    defaultText
) {

    const select =
        document.getElementById(
            elementId
        );

    if (
        !select ||
        select.tagName !==
        "SELECT"
    ) {

        return;

    }

    const previous =
        select.value;

    select.innerHTML =
        "";

    const defaultOption =
        document.createElement(
            "option"
        );

    defaultOption.value =
        "";

    defaultOption.textContent =
        defaultText;

    select.appendChild(
        defaultOption
    );

    years.forEach(year => {

        const option =
            document.createElement(
                "option"
            );

        option.value =
            String(
                year
            );

        option.textContent =
            String(
                year
            );

        select.appendChild(
            option
        );

    });

    if (
        Array
            .from(
                select.options
            )
            .some(
                option =>
                    option.value ===
                    previous
            )
    ) {

        select.value =
            previous;

    }

}

function populateProgramSelectForUnit(
    select,
    deliveryUnitName,
    defaultText
) {

    if (!select)
        return;

    const previous =
        select.value;

    select.innerHTML =
        "";

    const defaultOption =
        document.createElement(
            "option"
        );

    defaultOption.value =
        "";

    defaultOption.textContent =
        defaultText;

    select.appendChild(
        defaultOption
    );

    const programs =
        deliveryUnitName

            ? (
                getDeliveryUnit(
                    deliveryUnitName
                )?.programs ||
                []
            )

            : [
                ...new Set(
                    DELIVERY_UNITS.flatMap(
                        unit =>
                            unit.programs
                    )
                )
            ];

    programs.forEach(program => {

        const option =
            document.createElement(
                "option"
            );

        option.value =
            program;

        option.textContent =
            program;

        select.appendChild(
            option
        );

    });

    if (
        Array
            .from(
                select.options
            )
            .some(
                option =>
                    option.value ===
                    previous
            )
    ) {

        select.value =
            previous;

    }

}

/* =========================================================
   END - INDIVIDUAL ALUMNI EMPLOYABILITY ENHANCEMENT
========================================================= */

/* =========================================================
   PUBLIC ALUMNI SELF-SUBMISSION WORKFLOW
   FINAL COMPATIBILITY LAYER

This layer updates the existing system without removing the
   previous Head, Coordinator, Engagement, Archive, Account,
   Address, and Employability modules.

Public alumni:
   - No login required
   - Select Delivery Unit + Program + Batch
   - Submit personal / address / employability information
   - Record is routed to the coordinator assigned to the unit

Coordinator:
   - Monitors responses for assigned Delivery Unit only
   - Program summaries remain automatically computed

Head:
   - Continues to see all alumni employability records
========================================================= */

/* =========================================================
   FORMS - FINAL
========================================================= */

function initializeForms() {


    const alumniForm =
    document.getElementById(
        "alumniPublicForm"
    );

const submitButton =
    document.getElementById(
        "submitAlumniPublicForm"
    );

const confirmModal =
    document.getElementById(
        "alumniSubmitConfirmModal"
    );

const closeConfirmButton =
    document.getElementById(
        "closeAlumniSubmitConfirmModal"
    );

const reviewButton =
    document.getElementById(
        "reviewAlumniInformationBtn"
    );

const confirmSubmitButton =
    document.getElementById(
        "confirmAlumniInformationSubmitBtn"
    );


submitButton
    ?.addEventListener(
        "click",
        () => {

            if (
                !alumniForm ||
                !alumniForm.reportValidity()
            ) {

                return;

            }

            confirmModal
                ?.classList.remove(
                    "hidden"
                );

            confirmModal
                ?.classList.add(
                    "show",
                    "active"
                );

        }
    );


const closeAlumniSubmitConfirmModal = () => {

    confirmModal
        ?.classList.add(
            "hidden"
        );

    confirmModal
        ?.classList.remove(
            "show",
            "active"
        );

};


closeConfirmButton
    ?.addEventListener(
        "click",
        closeAlumniSubmitConfirmModal
    );


reviewButton
    ?.addEventListener(
        "click",
        closeAlumniSubmitConfirmModal
    );


confirmSubmitButton
    ?.addEventListener(
        "click",
        () => {

            closeAlumniSubmitConfirmModal();

            alumniForm
                ?.requestSubmit();

        }
    );
    document
        .getElementById(
            "alumniPublicForm"
        )
        ?.addEventListener(
            "submit",
            handlePublicAlumniSubmission
        );

    document
        .getElementById(
            "employabilityForm"
        )
        ?.addEventListener(
            "submit",
            handleEmployabilitySubmission
        );

    document
        .getElementById(
            "coordinatorForm"
        )
        ?.addEventListener(
            "submit",
            handleCoordinatorCreation
        );

    document
        .getElementById(
            "accountSettingsForm"
        )
        ?.addEventListener(
            "submit",
            handleAccountSettingsSubmission
        );
        const openOfficeSurveyButton =
    document.getElementById(
        "openOfficeSurveyForm"
    );

const officeSurveyPage =
    document.getElementById(
        "officeSurveyFormPage"
    );

const backFromOfficeSurveyButton =
    document.getElementById(
        "backToLoginFromOfficeSurvey"
    );


openOfficeSurveyButton
    ?.addEventListener(
        "click",
        () => {

            document
                .getElementById(
                    "loginPage"
                )
                ?.classList.add(
                    "hidden"
                );

            document
                .getElementById(
                    "publicAlumniFormPage"
                )
                ?.classList.add(
                    "hidden"
                );

            document
                .getElementById(
                    "app"
                )
                ?.classList.add(
                    "hidden"
                );

            officeSurveyPage
                ?.classList.remove(
                    "hidden"
                );

            window.scrollTo(
                0,
                0
            );

        }
    );


backFromOfficeSurveyButton
    ?.addEventListener(
        "click",
        () => {

            officeSurveyPage
                ?.classList.add(
                    "hidden"
                );

            document
                .getElementById(
                    "loginPage"
                )
                ?.classList.remove(
                    "hidden"
                );

            window.scrollTo(
                0,
                0
            );

        }
    );


const officeSurveyForm =
    document.getElementById(
        "officeSurveyForm"
    );

const officeSurveySubmitButton =
    document.getElementById(
        "submitOfficeSurveyForm"
    );

const officeSurveyConfirmModal =
    document.getElementById(
        "officeSurveySubmitConfirmModal"
    );

const closeOfficeSurveyConfirmButton =
    document.getElementById(
        "closeOfficeSurveySubmitConfirmModal"
    );

const reviewOfficeSurveyButton =
    document.getElementById(
        "reviewOfficeSurveyBtn"
    );

const confirmOfficeSurveySubmitButton =
    document.getElementById(
        "confirmOfficeSurveySubmitBtn"
    );

let officeSurveySubmissionConfirmed = false;

officeSurveySubmitButton
    ?.addEventListener(
        "click",
        event => {

            event.preventDefault();

            if (
                !officeSurveyForm ||
                !officeSurveyForm.reportValidity()
            ) {

                return;

            }

            officeSurveyConfirmModal
                ?.classList.remove(
                    "hidden"
                );

            officeSurveyConfirmModal
                ?.classList.add(
                    "show",
                    "active"
                );

        }
    );


const closeOfficeSurveySubmitConfirmModal = () => {

    officeSurveyConfirmModal
        ?.classList.add(
            "hidden"
        );

    officeSurveyConfirmModal
        ?.classList.remove(
            "show",
            "active"
        );

};


closeOfficeSurveyConfirmButton
    ?.addEventListener(
        "click",
        closeOfficeSurveySubmitConfirmModal
    );


reviewOfficeSurveyButton
    ?.addEventListener(
        "click",
        closeOfficeSurveySubmitConfirmModal
    );


confirmOfficeSurveySubmitButton
    ?.addEventListener(
        "click",
        () => {

            officeSurveySubmissionConfirmed = true;

            closeOfficeSurveySubmitConfirmModal();

            officeSurveyForm
                ?.requestSubmit();

        }
    );


officeSurveyForm
    ?.addEventListener(
        "submit",
        event => {

            event.preventDefault();

            if (
                !officeSurveySubmissionConfirmed
            ) {

                if (
                    !officeSurveyForm.reportValidity()
                ) {

                    return;

                }

                officeSurveyConfirmModal
                    ?.classList.remove(
                        "hidden"
                    );

                officeSurveyConfirmModal
                    ?.classList.add(
                        "show",
                        "active"
                    );

                return;

            }


            const formData =
                new FormData(
                    officeSurveyForm
                );


            const surveyResponse = {

                id:
                    window.crypto
                        ?.randomUUID
                        ?.() ||
                    `SURVEY-${Date.now()}`,

                ...Object.fromEntries(
                    formData.entries()
                ),

                submittedAt:
                    new Date()
                        .toISOString()

            };


            let savedSurveyResponses = [];

            try {

                savedSurveyResponses =
                    JSON.parse(
                        localStorage.getItem(
                            "alumniOfficeSurveyResponses"
                        )
                    ) || [];

            } catch (error) {

                savedSurveyResponses = [];

            }


            savedSurveyResponses.push(
                surveyResponse
            );


            localStorage.setItem(
                "alumniOfficeSurveyResponses",
                JSON.stringify(
                    savedSurveyResponses
                )
            );
        AlumniMore.sendSurvey(savedSurveyResponses[savedSurveyResponses.length - 1]);


            officeSurveySubmissionConfirmed =
                false;


            officeSurveyForm.reset();


            showNotification(
                "Survey Submitted",
                "Thank you. Your Office Survey response has been recorded successfully.",
                "success"
            );


            window.scrollTo(
                0,
                0
            );

        }
    );


}

/* =========================================================
   EMPLOYABILITY INITIALIZATION - FINAL
========================================================= */

function initializeEmployability() {

    initializeEmployabilityTabs();

    initializeHeadEmployabilityTabs();

    initializeAlumniEmploymentStatus();

    initializeIndividualEmployabilityFilters();

    initializeHeadIndividualEmployabilityFilters();

    initializeEmployabilitySummaryControls();

    initializeIndividualRecordActions();

    /*
            The address, contact-number, and uppercase helpers now
            operate on the PUBLIC Alumni Information Form.
        */

    initializeAlumniAddressFields();

    initializeAlumniContactNumber();

    initializeAlumniUppercaseInputs();

    initializePublicAlumniForm();

    initializePublicAlumniRecordActions();

    populateIndividualEmployabilityFilterOptions();

    populateHeadEmployabilityFilterOptions();

    populateIndividualEmployabilityYears();

}

/* =========================================================
   PUBLIC ALUMNI FORM INITIALIZATION
========================================================= */

function initializePublicAlumniForm() {

    AlumniPublicForm.initialize();

}

/* =========================================================
   PUBLIC PAGE VISIBILITY
========================================================= */

function showPublicAlumniFormPage() {
    AlumniPublicForm.showPage();

}

function closePublicAlumniFormPage() {
    AlumniPublicForm.closePage();

}

/* =========================================================
   PUBLIC DELIVERY UNIT / PROGRAM OPTIONS
========================================================= */

function populatePublicDeliveryUnits() {
    AlumniPublicForm.populateDeliveryUnits();

}

function populatePublicAlumniPrograms() {
    AlumniPublicForm.populatePrograms();

}

/* =========================================================
   PUBLIC ALUMNI SUBMISSION
========================================================= */

function handlePublicAlumniSubmission(
    event
) {
    window.AlumniPublicSubmission.handle(event);

}

/* =========================================================
   RESET PUBLIC ALUMNI FORM
========================================================= */

function resetPublicAlumniForm() {
    AlumniPublicForm.reset();

}

/* =========================================================
   CONTACT NUMBER - FINAL
========================================================= */

function initializeAlumniContactNumber() {} // any phone format is accepted

/* =========================================================
   UPPERCASE PUBLIC ALUMNI INPUTS - FINAL
========================================================= */

function initializeAlumniUppercaseInputs() {

    const ids = [

        "alumniLastName",
        "alumniFirstName",
        "alumniMiddleName",
        "alumniSuffix",

        "alumniPurok",
        "alumniHouseNumber",

        "alumniInternationalPostalCode",
        "alumniInternationalAddress",

        "alumniCompanyAgency",
        "alumniJobPosition",
        "alumniBusinessName",
        "alumniBusinessNature",
        "alumniOtherStatus",

        "alumniPublicReference",
        "alumniEmployabilityRemarks"

    ];

    ids.forEach(id => {

        const element =
            document.getElementById(
                id
            );

        if (!element)
            return;

        element.addEventListener(
            "input",
            () => {

                const start =
                    element.selectionStart;

                const end =
                    element.selectionEnd;

                element.value =
                    element.value
                        .toUpperCase();

                if (
                    typeof start ===
                    "number" &&
                    typeof end ===
                    "number" &&
                    typeof element.setSelectionRange ===
                    "function"
                ) {

                    element.setSelectionRange(
                        start,
                        end
                    );

                }

            }
        );

    });

    const email =
        document.getElementById(
            "alumniEmailAddress"
        );

    email
        ?.addEventListener(
            "input",
            () => {

                email.value =
                    email.value
                        .toLowerCase();

            }
        );

}

/* =========================================================
   COORDINATOR ALUMNI RESPONSE TABLE - FINAL
========================================================= */

function populateCoordinatorAlumniEmployabilityRecords() {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const tbody =
        document.getElementById(
            "coordinatorAlumniEmployabilityRecordsTable"
        ) ||
        document.getElementById(
            "alumniEmployabilityRecordsTable"
        );

    if (!tbody)
        return;

    const search =
        normalizeText(
            document.getElementById(
                "alumniEmployabilitySearch"
            )?.value ||
            ""
        );

    const year =
        document.getElementById(
            "alumniEmployabilityYearFilter"
        )?.value ||
        "";

    const program =
        document.getElementById(
            "alumniEmployabilityProgramFilter"
        )?.value ||
        "";

    const status =
        document.getElementById(
            "alumniEmployabilityStatusFilter"
        )?.value ||
        "";

    let records =
        alumniEmployabilityRecords.filter(
            record =>
                record.deliveryUnit ===
                currentUser.deliveryUnit
        );

    if (search) {

        records =
            records.filter(
                record =>
                    normalizeText(
                        [
                            record.fullName,
                            record.contactNumber,
                            record.emailAddress,
                            record.alumniReference,
                            record.program,
                            record.employmentStatus,
                            record.employmentSector,
                            record.presentAddress
                        ]
                            .join(
                                " "
                            )
                    )
                        .includes(
                            search
                        )
            );

    }

    if (year) {

        records =
            records.filter(
                record =>
                    String(
                        record.year
                    ) ===
                    String(
                        year
                    )
            );

    }

    if (program) {

        records =
            records.filter(
                record =>
                    record.program ===
                    program
            );

    }

    if (status) {

        records =
            records.filter(
                record =>
                    record.employmentStatus ===
                    status
            );

    }

    records.sort(
        (a, b) =>
            new Date(
                b.createdAt ||
                b.dateSubmitted ||
                0
            ) -
            new Date(
                a.createdAt ||
                a.dateSubmitted ||
                0
            )
    );

    tbody.innerHTML =
        "";

    if (
        records.length ===
        0
    ) {

        tbody.innerHTML = `
            <tr>
                <td
                    colspan="9"
                    class="empty-state"
                >
                    No alumni responses found.
                </td>
            </tr>
        `;

        return;

    }

    records.forEach(record => {

        const monitoringStatus =
            record.responseStatus ||
            "New";

        tbody.innerHTML += `
            <tr>

<td>
                    <strong>
                        ${escapeHTML(
            record.fullName
        )}
                    </strong>

${record.emailAddress
                ? `<br><small>${escapeHTML(
                    record.emailAddress
                )}</small>`
                : ""
            }
                </td>

<td>
                    ${escapeHTML(
                record.year
            )}
                </td>

<td>
                    ${escapeHTML(
                record.program
            )}
                </td>

<td>
                    ${renderEmploymentStatusBadge(
                record.employmentStatus
            )}
                </td>

<td>
                    ${escapeHTML(
                record.employmentSector ||
                (
                    record.employmentStatus ===
                        "Self-Employed"

                        ? "Self-Employed"

                        : "—"
                )
            )}
                </td>

<td>
                    ${escapeHTML(
                record.contactNumber ||
                "—"
            )}
                </td>

<td>
                    ${formatDate(
                record.createdAt ||
                record.dateSubmitted
            )}
                </td>

<td>
                    <span
                        class="
                            status-badge
                            ${monitoringStatus ===
                "Reviewed"
                ? "status-submitted"
                : "status-partial"
            }
                        "
                    >
                        ${escapeHTML(
                monitoringStatus
            )}
                    </span>
                </td>

<td>
                    <button
                        type="button"
                        class="btn btn-outline btn-sm"
                        data-view-alumni-response="${escapeHTML(
                record.id
            )}"
                    >
                        <i class="fa-solid fa-eye"></i>
                        View
                    </button>
                </td>

</tr>
        `;

    });

}

/* =========================================================
   COORDINATOR RESPONSE FILTER OPTIONS - FINAL
========================================================= */

function populateIndividualEmployabilityFilterOptions() {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const unit =
        getDeliveryUnit(
            currentUser.deliveryUnit
        );

    const select =
        document.getElementById(
            "alumniEmployabilityProgramFilter"
        );

    if (
        select &&
        unit
    ) {

        const previous =
            select.value;

        select.innerHTML = `
            <option value="">
                All Programs / Courses
            </option>
        `;

        unit.programs.forEach(program => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                program;

            option.textContent =
                program;

            select.appendChild(
                option
            );

        });

        if (
            unit.programs.includes(
                previous
            )
        ) {

            select.value =
                previous;

        }

    }

    /*
            The summary program selector still needs the
            coordinator's Delivery Unit programs.
        */

    const summaryProgram =
        document.getElementById(
            "employabilityProgram"
        );

    if (
        summaryProgram &&
        unit
    ) {

        const previous =
            summaryProgram.value;

        summaryProgram.innerHTML = `
            <option value="">
                Select Program / Course
            </option>
        `;

        unit.programs.forEach(program => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                program;

            option.textContent =
                program;

            summaryProgram.appendChild(
                option
            );

        });

        if (
            unit.programs.includes(
                previous
            )
        ) {

            summaryProgram.value =
                previous;

        }

    }

}

/* =========================================================
   ALUMNI RESPONSE VIEW / REVIEW
========================================================= */

function initializePublicAlumniRecordActions() {

    document.addEventListener(
        "click",
        event => {

            const button =
                event.target.closest(
                    "[data-view-alumni-response]"
                );

            if (!button)
                return;

            openAlumniResponseModal(
                button.dataset
                    .viewAlumniResponse
            );

        }
    );

}

function openAlumniResponseModal(
    recordId
) {

    if (!currentUser)
        return;

    const record =
        alumniEmployabilityRecords.find(
            item =>
                item.id ===
                recordId
        );

    if (!record)
        return;

    /*
            Coordinator can only open records routed to
            the coordinator's own Delivery Unit.
        */

    if (
        currentUser.role ===
        "coordinator" &&
        record.deliveryUnit !==
        currentUser.deliveryUnit
    ) {

        return;

    }

    const modal =
        document.getElementById(
            "documentModal"
        );

    const body =
        document.getElementById(
            "documentModalBody"
        );

    if (
        !modal ||
        !body
    ) {

        return;

    }

    const organization =
    record.companyAgency ||
    record.businessName ||
    "—";

body.innerHTML = `

    <div class="alumni-detail-section">
        <h3>02 — Profile of the Graduate</h3>

        <div class="document-info-grid">

            ${renderAlumniDetailItem(
                "Alumni Name",
                record.fullName
            )}

            ${renderAlumniDetailItem(
                "Sex",
                record.sex
            )}

            ${renderAlumniDetailItem(
                "Date of Birth",
                record.dateOfBirth
                    ? formatDateOnly(record.dateOfBirth)
                    : "—"
            )}

            ${renderAlumniDetailItem(
                "Civil Status",
                record.civilStatus
            )}

            ${renderAlumniDetailItem(
                "Exact Age",
                record.age || "—"
            )}

            ${renderAlumniDetailItem(
                "Contact Number",
                record.contactNumber
            )}

        </div>
    </div>


    <div class="alumni-detail-section">
        <h3>03 — Academic Information</h3>

        <div class="document-info-grid">

            ${renderAlumniDetailItem(
                "Delivery Unit",
                record.deliveryUnit
            )}

            ${renderAlumniDetailItem(
                "Program / Course",
                record.program
            )}

            ${renderAlumniDetailItem(
                "Batch / Year",
                record.year
            )}

        </div>
    </div>


    <div class="alumni-detail-section">
        <h3>04 — Present Address</h3>

        <div class="document-info-grid">

            ${renderAlumniDetailItem(
                "Present Address",
                record.presentAddress
            )}

        </div>
    </div>


    <div class="alumni-detail-section">
        <h3>05 — Licensure Examination</h3>

        <div class="document-info-grid">

            ${renderAlumniDetailItem(
                "Civil Service Examination",
                record.civilServiceTaken || "—"
            )}

            ${renderAlumniDetailItem(
                "Civil Service Type",
                record.civilServiceTaken === "Yes"
                    ? record.civilServiceType || "—"
                    : "—"
            )}

            ${renderAlumniDetailItem(
                "Board Examination",
                record.boardExamTaken || "—"
            )}

            ${renderAlumniDetailItem(
                "Board Examination Taken",
                record.boardExamTaken === "Yes"
                    ? record.boardExam || "—"
                    : "—"
            )}

        </div>
    </div>


    <div class="alumni-detail-section">
        <h3>06 — Employment Information</h3>

        <div class="document-info-grid">

            ${renderAlumniDetailItem(
                "Currently Employed",
                record.currentlyEmployed || "—"
            )}

            ${renderAlumniDetailItem(
                "Employment Status",
                record.employmentType ||
                record.employmentStatus ||
                "—"
            )}

            ${renderAlumniDetailItem(
                "Employment Sector",
                record.rawEmploymentSector ||
                record.employmentSector ||
                "—"
            )}

            ${renderAlumniDetailItem(
                "Company / Business",
                organization
            )}

            ${renderAlumniDetailItem(
                "Job Title / Designation",
                record.jobPosition || "—"
            )}

            ${renderAlumniDetailItem(
                "Type of Organization",
                record.organizationType || "—"
            )}

            ${renderAlumniDetailItem(
                "Related to Degree",
                record.employmentRelatedDegree || "—"
            )}

            ${renderAlumniDetailItem(
                "Reason for Not Being Employed",
                record.currentlyEmployed === "No"
                    ? record.unemploymentReason || "—"
                    : "—"
            )}

        </div>
    </div>


    <div class="alumni-detail-section">
        <h3>07 — First Job After Graduation</h3>

        <div class="document-info-grid">

            ${renderAlumniDetailItem(
                "Time to First Job",
                record.timeToFirstJob || "—"
            )}

            ${renderAlumniDetailItem(
                "Date Received",
                formatDate(
                    record.createdAt ||
                    record.dateSubmitted
                )
            )}

        </div>
    </div>


    <div class="alumni-detail-section alumni-consent-section">
        <h3>Data Privacy Consent</h3>

        <div class="document-info-grid">

            ${renderAlumniDetailItem(
                "Privacy Acknowledgement",
                record.privacyAcknowledgement
                    ? "Agreed"
                    : "Not Agreed"
            )}

            ${renderAlumniDetailItem(
                "Consent to Use Responses",
                record.privacyConsent
                    ? "Agreed"
                    : "Not Agreed"
            )}

            ${renderAlumniDetailItem(
                "Consent Date",
                record.consentDate
                    ? formatDateOnly(record.consentDate)
                    : "—"
            )}

        </div>
    </div>
`;

    body.scrollTop = 0;

    const viewDocumentButton =
        document.getElementById(
            "viewDocumentBtn"
        );

    viewDocumentButton
        ?.classList.add(
            "hidden"
        );

    modal.classList.add(
        "active"
    );

    modal.classList.add(
        "show"
    );

    /*
            Viewing a response counts as reviewed.
        */

    if (
        currentUser.role ===
        "coordinator" &&
        record.responseStatus !==
        "Reviewed"
    ) {

        record.responseStatus =
            "Reviewed";

        record.reviewedAt =
            new Date()
                .toISOString();

        record.reviewedBy =
            currentUser.name;

        if (record.alumniAccountId) AlumniMore.responseStatus(record);

        saveData();

        populateCoordinatorAlumniEmployabilityRecords();

    }

}

function renderAlumniDetailItem(
    label,
    value
) {

    return `
        <div class="document-info-item">

<label>
                ${escapeHTML(
        label
    )}
            </label>

<span>
                ${escapeHTML(
        value ?? "—"
    )}
            </span>

</div>
    `;

}

/* =========================================================
   DOCUMENT MODAL CLOSE - FINAL
========================================================= */

function closeDocumentModal() {

    const modal =
        document.getElementById(
            "documentModal"
        );

    modal?.classList.remove(
        "active"
    );

    modal?.classList.remove(
        "show"
    );

    document
        .getElementById(
            "viewDocumentBtn"
        )
        ?.classList.remove(
            "hidden"
        );

}

/* =========================================================
   COORDINATOR YEAR OPTIONS - FINAL
========================================================= */

function populateIndividualEmployabilityYears() {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const years =
        [
            ...new Set(
                alumniEmployabilityRecords
                    .filter(
                        record =>
                            record.deliveryUnit ===
                            currentUser.deliveryUnit
                    )
                    .map(
                        record =>
                            Number(
                                record.year
                            )
                    )
                    .filter(
                        Number.isFinite
                    )
            )
        ]
            .sort(
                (a, b) =>
                    b - a
            );

    populateYearSelect(
        "alumniEmployabilityYearFilter",
        years,
        "All Batches / Years"
    );

}

/* =========================================================
   PAGE REFRESH - FINAL PUBLIC-RESPONSE COMPATIBILITY
========================================================= */

function refreshPage(pageId) {

    window.AlumniAccounts?.updateCounts();

    switch (pageId) {

        case "headDashboard":

            populateHeadDashboard();

            break;

        case "monitoringMatrix":

            populateMonitoringMatrix();

            break;

        case "headEngagement":

            populateHeadEngagement();

            break;

        case "headEmployability":

            populateHeadEmployabilityFilterOptions();

            populateHeadEmployability();

            populateHeadAlumniEmployabilityRecords();

            break;

        case "documentArchive":

            populateDocumentArchive();

            break;

        case "coordinatorManagement":

            populateCoordinatorManagement();

            break;

        case "coordinatorHome":

            updateCoordinatorUnitDisplays();

            populateCoordinatorHome();

            break;

        case "submitEmployability":

            updateCoordinatorUnitDisplays();

            populateIndividualEmployabilityYears();

            populateIndividualEmployabilityFilterOptions();

            populateSummaryYearOptions();

            populateCoordinatorAlumniEmployabilityRecords();

            updateComputedEmployabilitySummary();

            break;

        case "submitEngagement":

            updateCoordinatorUnitDisplays();

            populateEngagementPrograms();

            break;

        case "submissionHistory":

            updateCoordinatorUnitDisplays();

            populateCoordinatorHistory();

            break;

               case "officeSurveyResults":

            populateOfficeSurveyResults();

            break;

        case "alumniReview":

            AlumniAccounts.renderList();

            break;

        case "accountSettings":

            populateAccountSettings();

            break;
        }

}


/* =========================================================
   OFFICE SURVEY RESULTS - HEAD
========================================================= */

function getOfficeSurveyResponses() {

    try {

        const records =
            JSON.parse(
                localStorage.getItem(
                    "alumniOfficeSurveyResponses"
                )
            ) || [];

        return Array.isArray(records)
            ? records
            : [];

    } catch (error) {

        console.error(
            "Unable to load Office Survey responses:",
            error
        );

        return [];

    }

}

function populateOfficeSurveyResults() {

    if (
        !currentUser ||
        currentUser.role !== "head"
    ) {
        return;
    }


  let responses =
    getOfficeSurveyResponses();


const selectedCollege =
    document.getElementById(
        "officeSurveyCollegeFilter"
    )?.value || "";

const selectedRating =
    document.getElementById(
        "officeSurveyRatingFilter"
    )?.value || "";

const searchText =
    document.getElementById(
        "officeSurveySearch"
    )?.value
        ?.trim()
        .toLowerCase() || "";


if (selectedCollege) {

    const normalizedSelectedCollege =
        String(
            selectedCollege
        )
            .replace(
                /\s*\([^)]*\)\s*$/,
                ""
            )
            .trim();


    responses =
        responses.filter(
            record => {

                const normalizedRecordCollege =
                    String(
                        record.respondentCollege || ""
                    )
                        .replace(
                            /\s*\([^)]*\)\s*$/,
                            ""
                        )
                        .trim();


                return (
                    normalizedRecordCollege ===
                    normalizedSelectedCollege
                );

            }
        );

}


if (selectedRating) {

    responses =
        responses.filter(
            record =>
                record.overallSatisfaction ===
                selectedRating
        );

}


if (searchText) {

    responses =
        responses.filter(
            record =>
                String(
                    record.respondentName || ""
                )
                    .toLowerCase()
                    .includes(
                        searchText
                    )
        );

}
/* =====================================================
   COLLEGE / DELIVERY UNIT FILTER OPTIONS
===================================================== */

const collegeFilter =
    document.getElementById(
        "officeSurveyCollegeFilter"
    );

if (collegeFilter) {

    const previousValue =
        collegeFilter.value;

    collegeFilter.innerHTML = `
        <option value="">
            All Colleges / Delivery Units
        </option>
    `;

    DELIVERY_UNITS.forEach(
        unit => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                unit.name;

            option.textContent =
                unit.name;

            collegeFilter.appendChild(
                option
            );

        }
    );

    const otherOption =
        document.createElement(
            "option"
        );

    otherOption.value =
        "Other / Visitor";

    otherOption.textContent =
        "Other / Visitor";

    collegeFilter.appendChild(
        otherOption
    );


    if (
        [...collegeFilter.options]
            .some(
                option =>
                    option.value ===
                    previousValue
            )
    ) {

        collegeFilter.value =
            previousValue;

    }

}

/* =====================================================
   SUMMARY CARDS
===================================================== */

setText(
    "officeSurveyTotalResponses",
    responses.length
);


    const excellentCount =
        responses.filter(
            record =>
                record.overallSatisfaction ===
                "Excellent"
        ).length;

    setText(
        "officeSurveyExcellentCount",
        excellentCount
    );


    const colleges =
        new Set(
            responses
                .map(
                    record =>
                        record.respondentCollege
                )
                .filter(Boolean)
        );

    setText(
        "officeSurveyCollegeCount",
        colleges.size
    );


    const feedbackCount =
        responses.filter(
            record =>
                String(
                    record.additionalFeedback || ""
                ).trim() ||

                String(
                    record.futureService || ""
                ).trim()
        ).length;

    setText(
        "officeSurveyFeedbackCount",
        feedbackCount
    );


    /* =====================================================
       TABLE
    ===================================================== */

    const tbody =
        document.getElementById(
            "officeSurveyResponsesTableBody"
        );

    if (!tbody)
        return;


    tbody.innerHTML =
        "";


    if (
        responses.length === 0
    ) {

        tbody.innerHTML = `
            <tr>
                <td
                    colspan="6"
                    class="empty-state"
                >
                    No Office Survey responses yet.
                </td>
            </tr>
        `;

        return;

    }


    const sortedResponses =
        [...responses].sort(
            (a, b) =>
                new Date(
                    b.submittedAt || 0
                ) -
                new Date(
                    a.submittedAt || 0
                )
        );


    sortedResponses.forEach(
        record => {

            tbody.innerHTML += `
                <tr>

                    <td>
                        ${formatDate(
                            record.submittedAt
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            record.respondentName ||
                            "Anonymous"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            record.respondentCollege ||
                            "—"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            record.overallSatisfaction ||
                            "—"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            record.transactionDuration ||
                            "—"
                        )}
                    </td>

                    <td>
                        <button
                            type="button"
                            class="btn btn-outline btn-sm"
                            data-view-office-survey="${escapeHTML(
                                record.id
                            )}"
                        >
                            <i class="fa-solid fa-eye"></i>
                            View
                        </button>
                    </td>

                </tr>
            `;

        }
    );

}

/* =========================================================
   OFFICE SURVEY RESULT FILTERS
========================================================= */

function initializeOfficeSurveyFilters() {

    document
        .getElementById(
            "officeSurveyCollegeFilter"
        )
        ?.addEventListener(
            "change",
            populateOfficeSurveyResults
        );


    document
        .getElementById(
            "officeSurveyRatingFilter"
        )
        ?.addEventListener(
            "change",
            populateOfficeSurveyResults
        );


    document
        .getElementById(
            "officeSurveySearch"
        )
        ?.addEventListener(
            "input",
            populateOfficeSurveyResults
        );

}

/* =========================================================
   OFFICE SURVEY MONTHLY REPORT CONTROLS
========================================================= */

function initializeOfficeSurveyMonthlyReport() {

    const monthSelect =
        document.getElementById(
            "officeSurveyReportMonth"
        );

    const yearSelect =
        document.getElementById(
            "officeSurveyReportYear"
        );

    if (
        !monthSelect ||
        !yearSelect
    ) {
        return;
    }


    const now =
        new Date();

    const currentMonth =
        now.getMonth() + 1;

    const currentYear =
        now.getFullYear();


    /* =====================================================
       GET YEARS FROM SAVED SURVEY RESPONSES
    ===================================================== */

    const responses =
        getOfficeSurveyResponses();

    const responseYears =
        responses
            .map(
                record => {

                    const date =
                        new Date(
                            record.submittedAt
                        );

                    return Number.isNaN(
                        date.getTime()
                    )
                        ? null
                        : date.getFullYear();

                }
            )
            .filter(Boolean);


    /* Always include current year */

    const years =
        [
            ...new Set(
                [
                    currentYear,
                    ...responseYears
                ]
            )
        ]
            .sort(
                (a, b) =>
                    b - a
            );


    yearSelect.innerHTML = `
        <option value="">
            Select Year
        </option>
    `;


    years.forEach(
        year => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                String(year);

            option.textContent =
                String(year);

            yearSelect.appendChild(
                option
            );

        }
    );


    /* =====================================================
       DEFAULT TO CURRENT MONTH + YEAR
    ===================================================== */
monthSelect.value =
    String(currentMonth);

yearSelect.value =
    String(currentYear);

/* =====================================================
   GENERATE MONTHLY REPORT
===================================================== */

const viewSummaryButton =
    document.getElementById(
        "viewOfficeSurveySummaryBtn"
    );

const generateButton =
    document.getElementById(
        "generateOfficeSurveyPdfBtn"
    );


/* VIEW SUMMARY */
viewSummaryButton
    ?.addEventListener(
        "click",
        () => {

            const reportData =
                getOfficeSurveyMonthlyReportData();

            if (!reportData) {
                return;
            }

            if (
                reportData.totalResponses === 0
            ) {

                showNotification(
                    "No Survey Data",
                    `No Office Survey responses were found for ${reportData.monthName} ${reportData.year}.`,
                    "error"
                );

                generateButton
                    ?.classList.add(
                        "hidden"
                    );

                return;
            }

            const evaluationSummary =
                buildOfficeSurveyEvaluationSummary(
                    reportData.responses
                );

            renderOfficeSurveyMonthlyCharts(
                reportData,
                evaluationSummary
            );

            generateButton
                ?.classList.remove(
                    "hidden"
                );

            showNotification(
                "Evaluation Summary Ready",
                `${reportData.totalResponses} Office Survey response(s) found for ${reportData.monthName} ${reportData.year}.`,
                "success"
            );

        }
    );


/* GENERATE PDF */
generateButton
    ?.addEventListener(
        "click",
        () => {

            const reportData =
                getOfficeSurveyMonthlyReportData();

            if (
                !reportData ||
                reportData.totalResponses === 0
            ) {
                return;
            }

            const evaluationSummary =
                buildOfficeSurveyEvaluationSummary(
                    reportData.responses
                );

            generateOfficeSurveyMonthlyPdf(
                reportData,
                evaluationSummary
            );

        }
    );

}

/* =========================================================
   OFFICE SURVEY MONTHLY REPORT DATA
========================================================= */

function getOfficeSurveyMonthlyReportData() {

    const monthSelect =
        document.getElementById(
            "officeSurveyReportMonth"
        );

    const yearSelect =
        document.getElementById(
            "officeSurveyReportYear"
        );


    const selectedMonth =
        Number(
            monthSelect?.value
        );

    const selectedYear =
        Number(
            yearSelect?.value
        );


    if (
        !selectedMonth ||
        !selectedYear
    ) {

        showNotification(
            "Reporting Period Required",
            "Select a reporting month and year first.",
            "error"
        );

        return null;

    }


    const responses =
        getOfficeSurveyResponses();


    const monthlyResponses =
        responses.filter(
            record => {

                const submittedDate =
                    new Date(
                        record.submittedAt
                    );

                if (
                    Number.isNaN(
                        submittedDate.getTime()
                    )
                ) {
                    return false;
                }

                return (
                    submittedDate.getMonth() + 1 ===
                        selectedMonth &&
                    submittedDate.getFullYear() ===
                        selectedYear
                );

            }
        );


    return {

        month:
            selectedMonth,

        year:
            selectedYear,

        monthName:
            monthSelect.options[
                monthSelect.selectedIndex
            ]?.textContent?.trim() || "",

        responses:
            monthlyResponses,

        totalResponses:
            monthlyResponses.length

    };

}

/* =========================================================
   OFFICE SURVEY MONTHLY EVALUATION SUMMARY
========================================================= */

function buildOfficeSurveyEvaluationSummary(
    responses
) {

    const ratings = [
        "Excellent",
        "Very Good",
        "Good",
        "Fair",
        "Poor"
    ];


    const questions = [

        {
            key: "friendly",
            label: "Friendly, attentive & helpfulness",
            section: "service"
        },

        {
            key: "knowledgeable",
            label: "Knows the job well",
            section: "service"
        },

        {
            key: "flexible",
            label: "Was flexible in handling request",
            section: "service"
        },

        {
            key: "accurateInformation",
            label: "Give me accurate information",
            section: "service"
        },

        {
            key: "appearance",
            label: "Appearance of service personnel",
            section: "service"
        },

        {
            key: "commitment",
            label: "Delivered what was committed",
            section: "service"
        },


        {
            key: "location",
            label: "Convenient located and easy to find",
            section: "office"
        },

        {
            key: "cleanliness",
            label: "Cleanliness of the premises",
            section: "office"
        },

        {
            key: "workingEnvironment",
            label: "Convenient working environment",
            section: "office"
        },

        {
            key: "officeHours",
            label: "Convenient office hours",
            section: "office"
        },

        {
            key: "personnelAvailability",
            label: "Availability of the office personnel",
            section: "office"
        },

        {
            key: "overallSatisfaction",
            label: "Overall customer satisfaction",
            section: "office"
        }

    ];


    const summary =
        questions.map(
            question => {

                const counts = {};

                ratings.forEach(
                    rating => {
                        counts[rating] = 0;
                    }
                );


                responses.forEach(
                    record => {

                        const value =
                            record[
                                question.key
                            ];

                        if (
                            ratings.includes(
                                value
                            )
                        ) {
                            counts[value]++;
                        }

                    }
                );


                return {

                    ...question,

                    counts

                };

            }
        );


    return {

        ratings,

        service:
            summary.filter(
                item =>
                    item.section ===
                    "service"
            ),

        office:
            summary.filter(
                item =>
                    item.section ===
                    "office"
            )

    };

}

/* =========================================================
   OFFICE SURVEY MONTHLY CHARTS
========================================================= */

let officeSurveyServiceChartInstance = null;
let officeSurveyOfficeChartInstance = null;


function renderOfficeSurveyMonthlyCharts(
    reportData,
    evaluationSummary
) {

    const summaryPanel =
        document.getElementById(
            "officeSurveyMonthlySummary"
        );

    const periodText =
        document.getElementById(
            "officeSurveySummaryPeriod"
        );

    const serviceCanvas =
        document.getElementById(
            "officeSurveyServiceChart"
        );

    const officeCanvas =
        document.getElementById(
            "officeSurveyOfficeChart"
        );


    if (
        !summaryPanel ||
        !serviceCanvas ||
        !officeCanvas
    ) {
        return;
    }


    summaryPanel.classList.remove(
        "hidden"
    );


    if (periodText) {

        periodText.textContent =
            `${reportData.monthName} ${reportData.year} • ${reportData.totalResponses} response(s)`;

    }

    console.log(
    "CHART TEST:",
    typeof Chart,
    Chart
);

console.log(
    "SERVICE CANVAS:",
    serviceCanvas
);

console.log(
    "OFFICE CANVAS:",
    officeCanvas
);

console.log(
    "EVALUATION SUMMARY:",
    evaluationSummary
);

    if (
        typeof Chart ===
        "undefined"
    ) {

        showNotification(
            "Chart Library Missing",
            "Chart.js is not loaded yet.",
            "error"
        );

        return;

    }


    officeSurveyServiceChartInstance
        ?.destroy();

    officeSurveyOfficeChartInstance
        ?.destroy();


    const ratings =
        evaluationSummary.ratings;


    const createDatasets =
        items =>
            ratings.map(
                rating => ({

                    label:
                        rating,

                    data:
                        items.map(
                            item =>
                                item.counts[
                                    rating
                                ] || 0
                        )

                })
            );


    officeSurveyServiceChartInstance =
        new Chart(
            serviceCanvas,
            {

                type:
                    "bar",

                data: {

                    labels:
                        evaluationSummary.service.map(
                            item =>
                                item.label
                        ),

                    datasets:
                        createDatasets(
                            evaluationSummary.service
                        )

                },

                options: {

                    responsive:
                        true,

                    maintainAspectRatio:
                        false,

                    scales: {

                        x: {
                            stacked:
                                false
                        },

                       y: {
    beginAtZero: true,

    ticks: {
        precision: 0,
        stepSize: 1
    },

    title: {
        display: true,
        text: "Number of Responses",
        font: {
            weight: "bold"
        }
    }
}

                    }

                }

            }
        );


    officeSurveyOfficeChartInstance =
        new Chart(
            officeCanvas,
            {

                type:
                    "bar",

                data: {

                    labels:
                        evaluationSummary.office.map(
                            item =>
                                item.label
                        ),

                    datasets:
                        createDatasets(
                            evaluationSummary.office
                        )

                },

                options: {

                    responsive:
                        true,

                    maintainAspectRatio:
                        false,

                    scales: {

                        x: {
                            stacked:
                                false
                        },

                       y: {
    beginAtZero: true,

    ticks: {
        precision: 0,
        stepSize: 1
    },

    title: {
        display: true,
        text: "Number of Responses",
        font: {
            weight: "bold"
        }
    }
}

                    }

                }

            }
        );


    summaryPanel.scrollIntoView({
        behavior:
            "smooth",

        block:
            "start"
    });

}
/* =========================================================
   OFFICE SURVEY MONTHLY PDF REPORT
========================================================= */

async function generateOfficeSurveyMonthlyPdf(
    reportData,
    evaluationSummary
) {

    if (
        !window.jspdf ||
        !window.jspdf.jsPDF ||
        !window.PDFLib
    ) {

        showNotification(
            "PDF Library Missing",
            "The PDF libraries are not loaded.",
            "error"
        );

        return;
    }


    try {

        const {
            jsPDF
        } = window.jspdf;

        const {
            PDFDocument
        } = window.PDFLib;


        /* =====================================================
           CREATE REPORT CONTENT
        ===================================================== */

        const doc =
            new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4"
            });


        const serviceCanvas =
            document.getElementById(
                "officeSurveyServiceChart"
            );

        const officeCanvas =
            document.getElementById(
                "officeSurveyOfficeChart"
            );


        const pageWidth =
            doc.internal.pageSize.getWidth();

        const margin =
            18;

        const contentWidth =
            pageWidth - margin * 2;


        /*
            IMPORTANT:
            We start lower because the official template
            already contains the UCN header.
        */

        let currentY =
            58;


        /* =====================================================
           REPORT TITLE
        ===================================================== */

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(
            14
        );

        doc.text(
            "MONTHLY OFFICE SURVEY EVALUATION REPORT",
            pageWidth / 2,
            currentY,
            {
                align: "center"
            }
        );


        currentY +=
            10;


        doc.setFontSize(
            10
        );

        doc.text(
            `Reporting Period: ${reportData.monthName} ${reportData.year}`,
            margin,
            currentY
        );


        currentY +=
            6;


        doc.text(
            `Total Responses: ${reportData.totalResponses}`,
            margin,
            currentY
        );


        currentY +=
            11;


        /* =====================================================
           PART I
        ===================================================== */

        doc.setFontSize(
            11
        );

        doc.text(
            "Part I - How Well Were You Served During the Visit?",
            margin,
            currentY
        );


        const serviceRows =
            evaluationSummary.service.map(
                item => [
                    item.label,
                    item.counts["Excellent"],
                    item.counts["Very Good"],
                    item.counts["Good"],
                    item.counts["Fair"],
                    item.counts["Poor"]
                ]
            );


        doc.autoTable({

            startY:
                currentY + 4,

            head: [[
                "Criteria",
                "Excellent",
                "Very Good",
                "Good",
                "Fair",
                "Poor"
            ]],

            body:
                serviceRows,

            theme:
                "grid",

            styles: {
                fontSize: 7,
                cellPadding: 2
            },

            headStyles: {
                fontStyle: "bold"
            },

            columnStyles: {
                0: {
                    cellWidth: 70
                }
            },

            margin: {
                left: margin,
                right: margin
            }

        });


        currentY =
            doc.lastAutoTable.finalY + 6;


        /* =====================================================
           PART I CHART
        ===================================================== */

        if (serviceCanvas) {

            const serviceImage =
                serviceCanvas.toDataURL(
                    "image/png"
                );

            /*
                Keep clear of the official footer.
            */

            if (
                currentY + 65 >
                245
            ) {

                doc.addPage();

                currentY =
                    58;

            }


            doc.addImage(
                serviceImage,
                "PNG",
                margin,
                currentY,
                contentWidth,
                65
            );


            currentY +=
                72;

        }


        /* =====================================================
           PART II
        ===================================================== */

        if (
            currentY + 60 >
            245
        ) {

            doc.addPage();

            currentY =
                58;

        }


        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(
            11
        );


        doc.text(
            "Part II - How Did You Find Our College/Office?",
            margin,
            currentY
        );


        const officeRows =
            evaluationSummary.office.map(
                item => [
                    item.label,
                    item.counts["Excellent"],
                    item.counts["Very Good"],
                    item.counts["Good"],
                    item.counts["Fair"],
                    item.counts["Poor"]
                ]
            );


        doc.autoTable({

            startY:
                currentY + 4,

            head: [[
                "Criteria",
                "Excellent",
                "Very Good",
                "Good",
                "Fair",
                "Poor"
            ]],

            body:
                officeRows,

            theme:
                "grid",

            styles: {
                fontSize: 7,
                cellPadding: 2
            },

            headStyles: {
                fontStyle: "bold"
            },

            columnStyles: {
                0: {
                    cellWidth: 70
                }
            },

            margin: {
                left: margin,
                right: margin
            }

        });


        currentY =
            doc.lastAutoTable.finalY + 6;


        /* =====================================================
           PART II CHART
        ===================================================== */

        if (officeCanvas) {

            if (
                currentY + 65 >
                245
            ) {

                doc.addPage();

                currentY =
                    58;

            }


            const officeImage =
                officeCanvas.toDataURL(
                    "image/png"
                );


            doc.addImage(
                officeImage,
                "PNG",
                margin,
                currentY,
                contentWidth,
                65
            );

        }


        /* =====================================================
           LOAD OFFICIAL PDF TEMPLATE
        ===================================================== */

        const templateResponse =
            await fetch(
                "templates/office-survey-report-template.pdf"
            );


        if (
            !templateResponse.ok
        ) {

            throw new Error(
                "Unable to load the Office Survey report template."
            );

        }


        const templateBytes =
            await templateResponse.arrayBuffer();


        const templatePdf =
            await PDFDocument.load(
                templateBytes
            );


        const templatePage =
            templatePdf.getPage(
                0
            );


        const templateSize =
            templatePage.getSize();


        /* =====================================================
           LOAD GENERATED REPORT
        ===================================================== */

        const reportBytes =
            doc.output(
                "arraybuffer"
            );


        const reportPdf =
            await PDFDocument.load(
                reportBytes
            );


        const finalPdf =
            await PDFDocument.create();


        const reportPages =
            reportPdf.getPages();


        /* =====================================================
           COMBINE TEMPLATE + REPORT CONTENT
        ===================================================== */

        for (
            let index = 0;
            index < reportPages.length;
            index++
        ) {

            const page =
                finalPdf.addPage([
                    templateSize.width,
                    templateSize.height
                ]);


            const embeddedTemplate =
                await finalPdf.embedPage(
                    templatePage
                );


            page.drawPage(
                embeddedTemplate,
                {
                    x: 0,
                    y: 0,
                    width:
                        templateSize.width,
                    height:
                        templateSize.height
                }
            );


            const embeddedReport =
                await finalPdf.embedPage(
                    reportPages[index]
                );


            page.drawPage(
                embeddedReport,
                {
                    x: 0,
                    y: 0,
                    width:
                        templateSize.width,
                    height:
                        templateSize.height
                }
            );

        }


        /* =====================================================
           DOWNLOAD FINAL PDF
        ===================================================== */

        const finalBytes =
            await finalPdf.save();


        const blob =
            new Blob(
                [finalBytes],
                {
                    type: "application/pdf"
                }
            );


        const fileName =
            `Office-Survey-${reportData.monthName}-${reportData.year}.pdf`;


        const downloadUrl =
            URL.createObjectURL(
                blob
            );


        const link =
            document.createElement(
                "a"
            );


        link.href =
            downloadUrl;

        link.download =
            fileName;


        document.body.appendChild(
            link
        );


        link.click();


        link.remove();


        URL.revokeObjectURL(
            downloadUrl
        );


        showNotification(
            "PDF Report Generated",
            `The Office Survey Evaluation Report for ${reportData.monthName} ${reportData.year} was generated successfully.`,
            "success"
        );


    } catch (error) {

        console.error(
            "Office Survey PDF generation failed:",
            error
        );


        showNotification(
            "PDF Generation Failed",
            "The Office Survey report could not be generated. Check the report template and try again.",
            "error"
        );

    }

}

/* =========================================================
   OFFICE SURVEY VIEW BUTTON
========================================================= */

function initializeOfficeSurveyResultActions() {

    document.addEventListener(
        "click",
        event => {

            const button =
                event.target.closest(
                    "[data-view-office-survey]"
                );

            if (!button)
                return;

            openOfficeSurveyResponseModal(
                button.dataset.viewOfficeSurvey
            );

        }
    );

}


function openOfficeSurveyResponseModal(
    responseId
) {

    const responses =
        getOfficeSurveyResponses();

    const record =
        responses.find(
            item =>
                item.id === responseId
        );

    if (!record)
        return;


    const modal =
        document.getElementById(
            "documentModal"
        );

    const body =
        document.getElementById(
            "documentModalBody"
        );

    if (
        !modal ||
        !body
    ) {
        return;
    }


    body.innerHTML = `

        <div class="office-survey-response-view">

            <div class="page-heading">

                <div>

                    <span class="section-label">
                        OFFICE SURVEY RESPONSE
                    </span>

                    <h3>
                        ${escapeHTML(
                            record.respondentName ||
                            "Anonymous Respondent"
                        )}
                    </h3>

                    <p>
                        Submitted:
                        ${formatDate(
                            record.submittedAt
                        )}
                    </p>

                </div>

            </div>


            <div class="form-section">

                <div class="form-section-heading">

                    <div class="form-section-number">
                        01
                    </div>

                    <div>
                        <h3>
                            Service Experience
                        </h3>
                    </div>

                </div>

                <div class="form-grid">

                    ${renderAlumniDetailItem(
                        "Friendly, attentive & helpfulness",
                        record.friendly || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Knows the job well",
                        record.knowledgeable || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Was flexible in handling request",
                        record.flexible || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Give me accurate information",
                        record.accurateInformation || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Appearance of service personnel",
                        record.appearance || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Delivered what was committed",
                        record.commitment || "—"
                    )}

                </div>

            </div>


            <div class="form-section">

                <div class="form-section-heading">

                    <div class="form-section-number">
                        02
                    </div>

                    <div>
                        <h3>
                            Transaction Duration
                        </h3>
                    </div>

                </div>

                <div class="form-grid">

                    ${renderAlumniDetailItem(
                        "How long did it take you to finish the transaction?",
                        record.transactionDuration || "—"
                    )}

                </div>

            </div>


            <div class="form-section">

                <div class="form-section-heading">

                    <div class="form-section-number">
                        03
                    </div>

                    <div>
                        <h3>
                            College / Office Evaluation
                        </h3>
                    </div>

                </div>

                <div class="form-grid">

                    ${renderAlumniDetailItem(
                        "Convenient located and easy to find",
                        record.location || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Cleanliness of the premises",
                        record.cleanliness || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Convenient working environment",
                        record.workingEnvironment || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Convenient office hours",
                        record.officeHours || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Availability of the office personnel",
                        record.personnelAvailability || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Overall Satisfaction",
                        record.overallSatisfaction || "—"
                    )}

                </div>

            </div>


            <div class="form-section">

                <div class="form-section-heading">

                    <div class="form-section-number">
                        04
                    </div>

                    <div>
                        <h3>
                            Feedback
                        </h3>
                    </div>

                </div>

                <div class="form-grid">

                    ${renderAlumniDetailItem(
                        "Additional Feedback",
                        record.additionalFeedback || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "How we might better serve you",
                        record.futureService || "—"
                    )}

                </div>

            </div>


            <div class="form-section">

                <div class="form-section-heading">

                    <div class="form-section-number">
                        05
                    </div>

                    <div>
                        <h3>
                            Respondent Information
                        </h3>
                    </div>

                </div>

                <div class="form-grid">

                    ${renderAlumniDetailItem(
                        "Name",
                        record.respondentName || "Anonymous"
                    )}

                    ${renderAlumniDetailItem(
                        "College / Delivery Unit",
                        record.respondentCollege || "—"
                    )}

                    ${renderAlumniDetailItem(
                        "Address",
                        record.respondentAddress || "—"
                    )}

                </div>

            </div>

        </div>

    `;


    document
        .getElementById(
            "viewDocumentBtn"
        )
        ?.classList.add(
            "hidden"
        );


    modal.classList.add(
        "show",
        "active"
    );

}

/* =========================================================
   END - PUBLIC ALUMNI SELF-SUBMISSION WORKFLOW
========================================================= */


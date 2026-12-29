/* =========================================================
   COORDINATOR HOME
========================================================= */

function populateCoordinatorHome() {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const tbody =
        document.getElementById(
            "coordinatorRecentSubmissions"
        );

    if (!tbody)
        return;

    const records =
        submissions
            .filter(
                item =>
                    item.deliveryUnit ===
                    currentUser.deliveryUnit
            )
            .sort(
                compareSubmissionDates
            )
            .slice(
                0,
                5
            );

    tbody.innerHTML =
        "";

    if (
        records.length === 0
    ) {

        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="empty-state">
                    No submissions yet.
                </td>
            </tr>
        `;

        return;

    }

    records.forEach(
        item => {

            const reportName =
                item.program
                    ? `${item.type} — ${item.program}`
                    : item.type;

            tbody.innerHTML += `
                <tr>

<td>
                        ${escapeHTML(reportName)}
                    </td>

<td>
                        ${escapeHTML(item.year)}
                    </td>

<td>
                        ${formatDate(item.dateSubmitted)}
                    </td>

<td>
                        <span class="status-badge status-submitted">
                            Submitted
                        </span>
                    </td>

</tr>
            `;

        }
    );

}

/* =========================================================
   COORDINATOR HISTORY
========================================================= */

function populateCoordinatorHistory() {

    if (
        !currentUser ||
        currentUser.role !==
        "coordinator"
    ) {

        return;

    }

    const tbody =
        document.getElementById(
            "submissionHistoryTable"
        );

    if (!tbody)
        return;

    let records =
        submissions.filter(
            item =>
                item.deliveryUnit ===
                currentUser.deliveryUnit
        );

    const year =
        document.getElementById(
            "historyYearFilter"
        )?.value;

    const type =
        document.getElementById(
            "historyTypeFilter"
        )?.value;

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

    records.sort(
        compareSubmissionDates
    );

    tbody.innerHTML =
        "";

    if (
        records.length === 0
    ) {

        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No submissions found.
                </td>
            </tr>
        `;

        return;

    }

    records.forEach(
        item => {

            const file =
                documents.find(
                    doc =>
                        doc.submissionId ===
                        item.id
                );

            tbody.innerHTML += `
                <tr>

<td>
                        ${escapeHTML(item.type)}

${item.program
                    ? `<br><small>${escapeHTML(item.program)}</small>`
                    : ""
                }
                    </td>

<td>
                        ${escapeHTML(item.year)}
                    </td>

<td>
                        ${formatDate(item.dateSubmitted)}
                    </td>

<td>
                        ${file
                    ? escapeHTML(file.documentName)
                    : "No Document"
                }
                    </td>

<td>
                        <span class="status-badge status-submitted">
                            Submitted
                        </span>
                    </td>

</tr>
            `;

        }
    );

}

/* =========================================================
   HEAD DASHBOARD
========================================================= */

function populateHeadDashboard() {

    if (
        !currentUser ||
        currentUser.role !==
        "head"
    ) {

        return;

    }

    setText(
        "totalDeliveryUnits",
        DELIVERY_UNITS.length
    );

    setText(
        "totalSubmissions",
        submissions.length
    );

    setText(
        "employabilitySubmissions",
        submissions.filter(
            item =>
                item.type ===
                "Employability"
        ).length
    );

    setText(
        "engagementSubmissions",
        submissions.filter(
            item =>
                item.type ===
                "Alumni Engagement"
        ).length
    );

    const tbody =
        document.getElementById(
            "recentSubmissionsTable"
        );

    if (!tbody)
        return;

    const records =
        [...submissions]
            .sort(
                compareSubmissionDates
            )
            .slice(
                0,
                10
            );

    tbody.innerHTML =
        "";

    if (
        records.length === 0
    ) {

        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No submissions yet.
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
                        ${escapeHTML(item.deliveryUnit)}
                    </td>

<td>
                        ${escapeHTML(item.type)}
                    </td>

<td>
                        ${escapeHTML(item.year)}
                    </td>

<td>
                        ${formatDate(item.dateSubmitted)}
                    </td>

<td>
                        <span class="status-badge status-submitted">
                            Submitted
                        </span>
                    </td>

</tr>
            `;

        }
    );

}

/* =========================================================
   HEAD ENGAGEMENT
========================================================= */

function populateHeadEngagement() {

    const tbody =
        document.getElementById(
            "engagementTable"
        );

    if (!tbody)
        return;

    let records =
        submissions.filter(
            item =>
                item.type ===
                "Alumni Engagement"
        );

    const year =
        document.getElementById(
            "engagementYearFilter"
        )?.value;

    const unit =
        document.getElementById(
            "engagementUnitFilter"
        )?.value;

    const nature =
        document.getElementById(
            "engagementNatureFilter"
        )?.value;

    if (year) {

        records =
            records.filter(
                item =>
                    String(item.year) ===
                    String(year)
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

    if (nature) {

        records =
            records.filter(
                item =>
                    item.participationNature?.includes(
                        nature
                    )
            );

    }

    tbody.innerHTML =
        "";

    if (
        records.length === 0
    ) {

        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    No Alumni Engagement records found.
                </td>
            </tr>
        `;

        return;

    }

    records.forEach(
    item => {

        const participation =
            [
                ...(item.participationNature || []),
                item.otherParticipation
            ]
                .filter(Boolean)
                .join(", ");


        const supportingDocument =
            documents.find(
                document =>
                    document.submissionId ===
                    item.id
            );
            tbody.innerHTML += `
                <tr>

<td>
                        ${escapeHTML(item.year)}
                    </td>

<td>
                        ${formatDateOnly(item.date)}
                    </td>

<td>
                        ${escapeHTML(item.activity)}
                    </td>

<td>
                        ${escapeHTML(participation)}
                    </td>

<td>
                        ${escapeHTML(
                item.program ||
                item.deliveryUnit
            )}
                    </td>

<td>
                        ${numberOrZero(
                item.alumniInvolved
            )}
                    </td>

<td>

    ${escapeHTML(
        item.supportingDocumentsAvailable ||
        "—"
    )}

    ${supportingDocument
        ? `
            <br>

            <button
                type="button"
                class="btn btn-outline btn-sm"
                onclick="openDocumentModal('${supportingDocument.id}')"
                style="margin-top: 6px;"
            >
                <i class="fa-solid fa-file-lines"></i>
                View Document
            </button>
        `
        : ""
    }

</td>
                        ${escapeHTML(
                item.remarks ||
                "—"
            )}
                    </td>

</tr>
            `;

        }
    );

}
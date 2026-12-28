/* =========================================================
   ENGAGEMENT PROGRAMS
========================================================= */

function populateEngagementPrograms() {

    const select =
        document.getElementById(
            "engagementProgram"
        );

    if (!select)
        return;

    const previous =
        select.value;

    select.innerHTML =
        `<option value="">
            Select Program / Course
        </option>`;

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

    unit.programs.forEach(
        program => {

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

        }
    );

    if (
        unit.programs.includes(
            previous
        )
    ) {

        select.value =
            previous;

    }

}

/* =========================================================
   ALUMNI ENGAGEMENT SUBMISSION
   YEAR IS DERIVED FROM DATE
========================================================= */

function handleEngagementSubmission(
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

    const date =
        document.getElementById(
            "engagementDate"
        )?.value || "";

    const program =
        document.getElementById(
            "engagementProgram"
        )?.value || "";

    const activity =
        document.getElementById(
            "alumniActivity"
        )?.value.trim() || "";

    const alumniInvolved =
        getNumberValue(
            "alumniInvolved"
        );

    const remarks =
        document.getElementById(
            "engagementRemarks"
        )?.value.trim() || "";

    const otherParticipation =
        document.getElementById(
            "otherParticipation"
        )?.value.trim() || "";

    const participationNature =
        Array
            .from(
                document.querySelectorAll(
                    'input[name="participationNature"]:checked'
                )
            )
            .map(
                item =>
                    item.value
            );

    const supportingOption =
        document.querySelector(
            'input[name="supportingDocumentsAvailable"]:checked'
        );

    if (!date) {

        return showNotification(
            "Date Required",
            "Select the activity date.",
            "error"
        );

    }

    const year =
        Number(
            date.substring(
                0,
                4
            )
        );

    if (!program) {

        return showNotification(
            "Program Required",
            "Select the Program / Course.",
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
            "Selected program does not belong to your assigned Delivery Unit.",
            "error"
        );

    }

    if (!activity) {

        return showNotification(
            "Activity Required",
            "Enter the Alumni Activity / Engagement.",
            "error"
        );

    }

    if (
        participationNature.length ===
        0
    ) {

        return showNotification(
            "Participation Required",
            "Select at least one Nature of Alumni Participation.",
            "error"
        );

    }

    if (
        participationNature.includes(
            "Others"
        ) &&
        !otherParticipation
    ) {

        return showNotification(
            "Specify Participation",
            "Please specify the other participation type.",
            "error"
        );

    }

    if (!supportingOption) {

        return showNotification(
            "Supporting Documents",
            "Indicate whether supporting documents are available.",
            "error"
        );

    }

    const submissionId =
        generateId(
            "ENG"
        );

    const dateSubmitted =
        new Date()
            .toISOString();

    submissions.push({

        id:
            submissionId,

        type:
            "Alumni Engagement",

        year,

        date,

        deliveryUnit:
            currentUser.deliveryUnit,

        collegeDepartment:
            currentUser.deliveryUnit,

        program,

        activity,

        participationNature,

        otherParticipation,

        alumniInvolved,

        supportingDocumentsAvailable:
            supportingOption.value,

        remarks,

        submittedBy:
            currentUser.name,

        username:
            currentUser.username,

        dateSubmitted,

        status:
            "Submitted"

    });

    const file =
        document.getElementById(
            "engagementDocument"
        )?.files?.[0];

   if (file) {

    const documentRecord = {

        id:
            generateId("DOC"),

        submissionId,

        documentName:
            file.name,

        type:
            "Alumni Engagement",

        deliveryUnit:
            currentUser.deliveryUnit,

        program,

        submittedBy:
            currentUser.name,

        year,

        dateSubmitted,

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

    };


    reader.onerror = () => {

        showNotification(
            "File Read Failed",
            "The uploaded supporting document could not be saved.",
            "error"
        );

    };


    reader.readAsDataURL(
        file
    );

}
 saveData();

    event.target.reset();

    updateCoordinatorUnitDisplays();
    populateEngagementPrograms();
    populateFilterYears();

    showNotification(
        "Submission Successful",
        "Alumni Engagement report submitted successfully.",
        "success"
    );

    showPage(
        "submissionHistory"
    );

}

function initializeEngagement() {

    document
        .getElementById(
            "engagementForm"
        )
        ?.addEventListener(
            "submit",
            handleEngagementSubmission
        );

}
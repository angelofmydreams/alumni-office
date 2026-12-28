/* =========================================================
   PUBLIC ALUMNI SUBMISSION - FINAL RUNTIME OWNER
========================================================= */

function handlePublicAlumniSubmission(event) {

    event.preventDefault();

    try {

        /* =====================================================
           COLLECT FORM DATA
        ===================================================== */

        const publicFormData =
            AlumniPublicForm.collect(
                getUppercaseInputValue
            );


        const {

            /* =================================================
               DATA PRIVACY
            ================================================= */

            privacyAcknowledgement,
            privacyConsent,
            consentDate,


            /* =================================================
               PROFILE
            ================================================= */

            lastName,
            firstName,
            middleName,
            suffix,
            fullName,

            sex,
            dateOfBirth,
            civilStatus,
            civilStatusOther,

            age,
            contactNumber,

            deliveryUnit,
            program,
            year,


            /* =================================================
               ADDRESS
            ================================================= */

            addressType,
            country,

            province,
            municipality,
            barangay,
            zipCode,
            purok,
            houseNumber,

            internationalCountry,
            internationalProvince,
            internationalCity,
            internationalPostalCode,
            internationalAddress,

            presentAddress,


            /* =================================================
               LICENSURE
            ================================================= */

            civilServiceTaken,
            civilServiceType,

            boardExamTaken,
            boardExam,


            /* =================================================
               EMPLOYMENT
            ================================================= */

           currentlyEmployed,

unemploymentReason,
unemploymentOther,

employmentStatus,
employmentSector,

companyAgency,

organizationType,
organizationOther,

employmentRelatedDegree,
jobPosition,

timeToFirstJob

        } = publicFormData;



        /* =====================================================
           DATA PRIVACY VALIDATION
        ===================================================== */

        if (!privacyAcknowledgement) {

            return showNotification(
                "Data Privacy Acknowledgement Required",
                "Please confirm that you understand how your information will be used.",
                "error"
            );

        }


        if (!privacyConsent) {

            return showNotification(
                "Consent Required",
                "Please provide your consent before submitting the form.",
                "error"
            );

        }


        if (!consentDate) {

            return showNotification(
                "Consent Date Required",
                "The consent date could not be recorded.",
                "error"
            );

        }



        /* =====================================================
           PROFILE VALIDATION
        ===================================================== */

        if (!lastName) {

            return showNotification(
                "Last Name Required",
                "Enter your last name.",
                "error"
            );

        }


        if (!firstName) {

            return showNotification(
                "First Name Required",
                "Enter your first name.",
                "error"
            );

        }


        if (!sex) {

            return showNotification(
                "Sex Required",
                "Select your sex.",
                "error"
            );

        }


        if (!civilStatus) {

            return showNotification(
                "Civil Status Required",
                "Select your civil status.",
                "error"
            );

        }

        if (!dateOfBirth) {
    return showNotification(
        "Date of Birth Required",
        "Enter your date of birth.",
        "error"
    );
}

const birthDate =
    new Date(
        `${dateOfBirth}T00:00:00`
    );

const today =
    new Date();

if (
    Number.isNaN(
        birthDate.getTime()
    ) ||
    birthDate > today
) {
    return showNotification(
        "Invalid Date of Birth",
        "Enter a valid date of birth.",
        "error"
    );
}


        if (
            civilStatus === "Others" &&
            !civilStatusOther
        ) {

            return showNotification(
                "Civil Status Details Required",
                "Please specify your civil status.",
                "error"
            );

        }


        if (
            !Number.isInteger(age) ||
            age < 15 ||
            age > 100
        ) {

            return showNotification(
                "Invalid Age",
                "Enter a valid age.",
                "error"
            );

        }


        if (
            !/^[0-9+()\-\s]{7,20}$/.test(contactNumber)
        ) {

            return showNotification(
                "Invalid Contact Number",
                "Enter a valid contact number.",
                "error"
            );

        }



        /* =====================================================
           COLLEGE / PROGRAM VALIDATION
        ===================================================== */

        const unit =
            getDeliveryUnit(
                deliveryUnit
            );


        if (!unit) {

            return showNotification(
                "College Required",
                "Select a valid College / Delivery Unit.",
                "error"
            );

        }


        if (
            !program ||
            !unit.programs.includes(
                program
            )
        ) {

            return showNotification(
                "Program Required",
                "Select a valid Program / Course under your College / Delivery Unit.",
                "error"
            );

        }


        if (
            !Number.isInteger(year) ||
            year < 1900 ||
            year > 2100
        ) {

            return showNotification(
                "Invalid Graduation Year",
                "Enter a valid Year Graduated.",
                "error"
            );

        }



        /* =====================================================
           PRESENT ADDRESS VALIDATION
        ===================================================== */

        if (
            addressType ===
            "PHILIPPINES"
        ) {

            if (
                !province ||
                !municipality ||
                !barangay
            ) {

                return showNotification(
                    "Address Required",
                    "Select your Province, City / Municipality, and Barangay.",
                    "error"
                );

            }

        } else {

            if (
                !internationalCountry ||
                !internationalCity ||
                !internationalAddress
            ) {

                return showNotification(
                    "Address Required",
                    "Complete your international Country, City, and Street / Building / House address.",
                    "error"
                );

            }

        }



        /* =====================================================
           LICENSURE VALIDATION
        ===================================================== */

        if (!civilServiceTaken) {

            return showNotification(
                "Civil Service Examination Required",
                "Indicate whether you took the Civil Service Examination.",
                "error"
            );

        }


        if (
            civilServiceTaken === "Yes" &&
            !civilServiceType
        ) {

            return showNotification(
                "Civil Service Level Required",
                "Select Professional or Sub-Professional.",
                "error"
            );

        }


        if (!boardExamTaken) {

            return showNotification(
                "Board Examination Required",
                "Indicate whether you took a Board Examination.",
                "error"
            );

        }


        if (
            boardExamTaken === "Yes" &&
            !boardExam
        ) {

            return showNotification(
                "Board Examination Details Required",
                "Select the Board Examination you took.",
                "error"
            );

        }



        /* =====================================================
           EMPLOYMENT VALIDATION
        ===================================================== */

        if (!currentlyEmployed) {

            return showNotification(
                "Employment Information Required",
                "Indicate whether you are currently employed.",
                "error"
            );

        }



        /* =====================================================
           NOT CURRENTLY EMPLOYED
        ===================================================== */

        if (
            currentlyEmployed ===
            "No"
        ) {

            if (!unemploymentReason) {

                return showNotification(
                    "Reason Required",
                    "Select the reason why you are currently not employed.",
                    "error"
                );

            }


            if (
                unemploymentReason ===
                    "Others" &&
                !unemploymentOther
            ) {

                return showNotification(
                    "Reason Details Required",
                    "Please specify your reason for not being employed.",
                    "error"
                );

            }

        }



        /* =====================================================
           CURRENTLY EMPLOYED
        ===================================================== */

        if (
            currentlyEmployed ===
            "Yes"
        ) {

            if (!employmentStatus) {

                return showNotification(
                    "Employment Status Required",
                    "Select your employment status.",
                    "error"
                );

            }

            if (!companyAgency) {

    return showNotification(
        "Company / Business Required",
        "Enter your company, agency, or business name.",
        "error"
    );

}


            if (!jobPosition) {

                return showNotification(
                    "Job Title Required",
                    "Enter your Job Title / Designation.",
                    "error"
                );

            }


            if (!employmentSector) {

                return showNotification(
                    "Employment Sector Required",
                    "Select your employment sector.",
                    "error"
                );

            }


            if (!organizationType) {

                return showNotification(
                    "Organization Type Required",
                    "Select the type of organization where you are employed.",
                    "error"
                );

            }


            if (
                organizationType ===
                    "Others" &&
                !organizationOther
            ) {

                return showNotification(
                    "Organization Details Required",
                    "Please specify the type of organization.",
                    "error"
                );

            }


            if (!employmentRelatedDegree) {

                return showNotification(
                    "Related to Field Required",
                    "Indicate whether your current job is related to your field of study.",
                    "error"
                );

            }

        }



        /* =====================================================
           FIRST JOB VALIDATION
        ===================================================== */

        if (!timeToFirstJob) {

            return showNotification(
                "First Job Information Required",
                "Select how long it took for you to get your first job after graduation.",
                "error"
            );

        }



        /* =====================================================
           DUPLICATE CHECK
        ===================================================== */

        const duplicateResponseType =
            AlumniPublicValidation
                .findDuplicateResponse(
                    alumniEmployabilityRecords,
                    {
                        deliveryUnit,
                        program,
                        year,
                        fullName
                    }
                );


        if (
            duplicateResponseType ===
            "identity"
        ) {

            return showNotification(
                "Existing Alumni Response",
                "A response with the same alumni identity, program, and graduation year already exists.",
                "error"
            );

        }



        /* =====================================================
           ASSIGNED COORDINATOR
        ===================================================== */

        const assignedCoordinator =
            accounts.find(
                account =>
                    account.role ===
                        "coordinator" &&

                    account.deliveryUnit ===
                        deliveryUnit
            ) ||
            null;



        /* =====================================================
           NORMALIZE EMPLOYMENT STATUS
           FOR EXISTING REPORT COMPATIBILITY
        ===================================================== */

        let normalizedEmploymentStatus =
            "";


        if (
            currentlyEmployed ===
            "Yes"
        ) {

            normalizedEmploymentStatus =
                employmentStatus ===
                "Self-Employed"
                    ? "Self-Employed"
                    : "Employed";

        } else {

            switch (
                unemploymentReason
            ) {

                case "Further Studies":

                    normalizedEmploymentStatus =
                        "Further Studies";

                    break;


                case "No Job Opportunity":

                    normalizedEmploymentStatus =
                        "Seeking Employment";

                    break;


                default:

                    normalizedEmploymentStatus =
                        "Not Seeking Employment";

                    break;

            }

        }



        /* =====================================================
           NORMALIZE EMPLOYMENT SECTOR
        ===================================================== */

        let compatibleEmploymentSector =
            employmentSector ||
            "";


        if (
            employmentSector ===
            "Government"
        ) {

            compatibleEmploymentSector =
                "Public / Government";

        }



        /* =====================================================
           CREATE RECORD
        ===================================================== */

        const now =
            new Date()
                .toISOString();


        const record = {

            id:
                generateId(
                    "ALUM"
                ),


            /* =================================================
               DATA PRIVACY
            ================================================= */
privacyAcknowledgement:
    Boolean(
        privacyAcknowledgement
    ),

privacyConsent:
    Boolean(
        privacyConsent
    ),

consentDate,

consentRecordedAt:
    now,

consentVersion:
    "2026-09-01",

privacyAcknowledgementText:
    "I understand that the information I provide will be kept confidential and used solely for research, academic planning, and institutional development in accordance with Republic Act No. 10173, or the Data Privacy Act of 2012.",

privacyConsentText:
    "I give my consent for my responses to be used for the purposes stated above.",

            /* =================================================
               PROFILE
            ================================================= */

            lastName,

            firstName,

            middleName,

            suffix,

            fullName,

          sex,

dateOfBirth,

civilStatus,

            civilStatusOther:
                civilStatus ===
                "Others"
                    ? civilStatusOther
                    : "",

            age,

            contactNumber,

            year,

            graduationYear:
                year,

            deliveryUnit,

            program,


            /* =================================================
               PRESENT ADDRESS
            ================================================= */

            addressType,

            country,

            province,

            municipality,

            barangay,

            zipCode,

            purok,

            houseNumber,

            internationalCountry,

            internationalProvince,

            internationalCity,

            internationalPostalCode,

            internationalAddress,

            presentAddress,


            /* =================================================
               LICENSURE
            ================================================= */

            civilServiceTaken,

            civilServiceType:
                civilServiceTaken ===
                "Yes"
                    ? civilServiceType
                    : "",

            boardExamTaken,

            boardExam:
                boardExamTaken ===
                "Yes"
                    ? boardExam
                    : "",


            /* =================================================
               EMPLOYMENT
            ================================================= */

            currentlyEmployed,

            unemploymentReason:
                currentlyEmployed ===
                "No"
                    ? unemploymentReason
                    : "",

            unemploymentOther:
                currentlyEmployed ===
                    "No" &&
                unemploymentReason ===
                    "Others"
                    ? unemploymentOther
                    : "",

            employmentStatus:
                normalizedEmploymentStatus,

            employmentType:
                currentlyEmployed ===
                "Yes"
                    ? employmentStatus
                    : "",

            employmentSector:
                currentlyEmployed ===
                "Yes"
                    ? compatibleEmploymentSector
                    : "",

            rawEmploymentSector:
                currentlyEmployed ===
                "Yes"
                    ? employmentSector
                    : "",

            employmentRelatedDegree:
                currentlyEmployed ===
                "Yes"
                    ? employmentRelatedDegree
                    : "",

            jobPosition:
                currentlyEmployed ===
                "Yes"
                    ? jobPosition
                    : "",

            organizationType:
                currentlyEmployed ===
                "Yes"
                    ? organizationType
                    : "",

            organizationOther:
                currentlyEmployed ===
                    "Yes" &&
                organizationType ===
                    "Others"
                    ? organizationOther
                    : "",

            timeToFirstJob,


            /* =================================================
               LEGACY COMPATIBILITY
            ================================================= */

            companyAgency:
    currentlyEmployed === "Yes"
        ? companyAgency
        : "",

            businessName:
                "",

            businessNature:
                "",

            otherStatus:
                "",

            remarks:
                "",

            emailAddress:
                "",

            alumniReference:
                "",

            studentNumber:
                "",

            /* =================================================
               ROUTING
            ================================================= */

            source:
                "Public Alumni Form",

            submittedBy:
                "Alumni Respondent",

            encodedBy:
                "Alumni Self-Submission",

            username:
                null,

            routedCoordinatorId:
                assignedCoordinator?.id ||
                null,

            routedCoordinatorName:
                assignedCoordinator?.name ||
                "",

            routedCoordinatorUsername:
                assignedCoordinator?.username ||
                "",


            /* =================================================
               MONITORING
            ================================================= */

            responseStatus:
                "New",

            createdAt:
                now,

            updatedAt:
                now,

            dateSubmitted:
                now

        };



        /* =====================================================
           SAVE RECORD
        ===================================================== */

        alumniEmployabilityRecords.push(
            record
        );


        saveData();



        /* =====================================================
           REFRESH HEAD DATA
        ===================================================== */

        populateFilterYears();

        populateHeadEmployabilityFilterOptions();

        populateHeadEmployability();

        populateHeadAlumniEmployabilityRecords();



        /* =====================================================
           REFRESH COORDINATOR DATA
        ===================================================== */

        if (
            currentUser?.role ===
            "coordinator"
        ) {

            populateIndividualEmployabilityYears();

            populateIndividualEmployabilityFilterOptions();

            populateCoordinatorAlumniEmployabilityRecords();

            populateSummaryYearOptions();

            updateComputedEmployabilitySummary();

        }



        /* =====================================================
           RESET FORM
        ===================================================== */

        resetPublicAlumniForm();



        /* =====================================================
           SUCCESS MESSAGE
        ===================================================== */

        showNotification(
            "Response Submitted",

            assignedCoordinator
                ? `Thank you. Your response was submitted and routed to ${assignedCoordinator.name}.`
                : "Thank you. Your response was submitted to the Alumni Affairs system.",

            "success"
        );


        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });


    } catch (error) {

        console.error(
            "Unable to submit public alumni response:",
            error
        );


        showNotification(
            "Submission Error",
            "The form could not be submitted. Please review the fields and try again.",
            "error"
        );

    }

}



/* =========================================================
   PUBLIC API
========================================================= */

window.AlumniPublicSubmission =
    Object.freeze({

        handle:
            handlePublicAlumniSubmission

    });
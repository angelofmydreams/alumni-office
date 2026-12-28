(function () {

    /* =========================================================
       BASIC HELPERS
    ========================================================= */

    function uppercaseValue(id, readUppercase) {
        return readUppercase(id);
    }


    function getValue(id) {
        return document.getElementById(id)?.value || "";
    }


    function getChecked(id) {
        return Boolean(
            document.getElementById(id)?.checked
        );
    }


    function setRequired(id, required) {
        const element =
            document.getElementById(id);

        if (!element) {
            return;
        }

        element.required =
            Boolean(required);
    }


    function showElement(id, visible) {
        const element =
            document.getElementById(id);

        if (!element) {
            return;
        }

        element.classList.toggle(
            "hidden",
            !visible
        );
    }


    /* =========================================================
       COLLECT PUBLIC ALUMNI FORM DATA
    ========================================================= */

    function collect(readUppercase) {

        /* =====================================================
           DATA PRIVACY
        ===================================================== */

        const privacyAcknowledgement =
            getChecked(
                "alumniPrivacyAcknowledgement"
            );

        const privacyConsent =
            getChecked(
                "alumniPrivacyConsent"
            );

        const consentDate =
            getValue(
                "alumniConsentDate"
            );


        /* =====================================================
           PROFILE OF THE GRADUATE
        ===================================================== */

        const lastName =
            uppercaseValue(
                "alumniLastName",
                readUppercase
            );

        const firstName =
            uppercaseValue(
                "alumniFirstName",
                readUppercase
            );

        const middleName =
            uppercaseValue(
                "alumniMiddleName",
                readUppercase
            );

        const suffix =
            uppercaseValue(
                "alumniSuffix",
                readUppercase
            );

        const fullName =
            [
                firstName,
                middleName,
                lastName,
                suffix
            ]
                .filter(Boolean)
                .join(" ");

        const sex =
            getValue(
                "alumniSex"
            );

            const dateOfBirth =
    getValue("alumniDateOfBirth");

        const civilStatus =
            getValue(
                "alumniCivilStatus"
            );

        const civilStatusOther =
            civilStatus === "Others"
                ? uppercaseValue(
                    "alumniCivilStatusOther",
                    readUppercase
                )
                : "";
const age =
    Number(
        getValue(
            "alumniAge"
        )
    );

const contactNumber =
    (
        document
            .getElementById(
                "alumniContactNumber"
            )
            ?.value || ""
    )
        .trim();


        const deliveryUnit =
            getValue(
                "alumniPublicDeliveryUnit"
            );

        const program =
            getValue(
                "alumniProgram"
            );

        const year =
            Number(
                getValue(
                    "alumniBatchYear"
                )
            );


        /* =====================================================
           PRESENT ADDRESS
           EXISTING STRUCTURE RETAINED
        ===================================================== */

        const addressType =
            getValue(
                "alumniCountry"
            ) === "OTHER"
                ? "INTERNATIONAL"
                : "PHILIPPINES";


        const address =
            addressType === "PHILIPPINES"
                ? {

                    country:
                        "PHILIPPINES",

                    province:
                        uppercaseValue(
                            "alumniProvince",
                            readUppercase
                        ),

                    municipality:
                        uppercaseValue(
                            "alumniMunicipality",
                            readUppercase
                        ),

                    barangay:
                        uppercaseValue(
                            "alumniBarangay",
                            readUppercase
                        ),

                    zipCode:
                        uppercaseValue(
                            "alumniZipCode",
                            readUppercase
                        ),

                    purok:
                        uppercaseValue(
                            "alumniPurok",
                            readUppercase
                        ),

                    houseNumber:
                        uppercaseValue(
                            "alumniHouseNumber",
                            readUppercase
                        ),

                    internationalCountry:
                        "",

                    internationalProvince:
                        "",

                    internationalCity:
                        "",

                    internationalPostalCode:
                        "",

                    internationalAddress:
                        ""

                }
                : {

                    country:
                        uppercaseValue(
                            "alumniInternationalCountry",
                            readUppercase
                        ),

                    province:
                        "",

                    municipality:
                        "",

                    barangay:
                        "",

                    zipCode:
                        "",

                    purok:
                        "",

                    houseNumber:
                        "",

                    internationalCountry:
                        uppercaseValue(
                            "alumniInternationalCountry",
                            readUppercase
                        ),

                    internationalProvince:
                        uppercaseValue(
                            "alumniInternationalProvince",
                            readUppercase
                        ),

                    internationalCity:
                        uppercaseValue(
                            "alumniInternationalCity",
                            readUppercase
                        ),

                    internationalPostalCode:
                        uppercaseValue(
                            "alumniInternationalPostalCode",
                            readUppercase
                        ),

                    internationalAddress:
                        uppercaseValue(
                            "alumniInternationalAddress",
                            readUppercase
                        )

                };


        const presentAddress =
            addressType === "PHILIPPINES"
                ? [
                    address.houseNumber,
                    address.purok,
                    address.barangay,
                    address.municipality,
                    address.province,
                    address.zipCode,
                    address.country
                ]
                    .filter(Boolean)
                    .join(", ")
                : [
                    address.internationalAddress,
                    address.internationalCity,
                    address.internationalProvince,
                    address.internationalPostalCode,
                    address.internationalCountry
                ]
                    .filter(Boolean)
                    .join(", ");


        /* =====================================================
           LICENSURE EXAMINATION
        ===================================================== */

        const civilServiceTaken =
            getValue(
                "alumniCivilServiceTaken"
            );

        const civilServiceType =
            civilServiceTaken === "Yes"
                ? getValue(
                    "alumniCivilServiceType"
                )
                : "";


        const boardExamTaken =
            getValue(
                "alumniBoardExamTaken"
            );

        const boardExam =
            boardExamTaken === "Yes"
                ? getValue(
                    "alumniBoardExam"
                )
                : "";


        /* =====================================================
           EMPLOYMENT INFORMATION
        ===================================================== */

        const currentlyEmployed =
            getValue(
                "alumniCurrentlyEmployed"
            );


        const unemploymentReason =
            currentlyEmployed === "No"
                ? getValue(
                    "alumniUnemploymentReason"
                )
                : "";


        const unemploymentOther =
            currentlyEmployed === "No" &&
            unemploymentReason === "Others"
                ? uppercaseValue(
                    "alumniUnemploymentOther",
                    readUppercase
                )
                : "";


        const employmentStatus =
            currentlyEmployed === "Yes"
                ? getValue(
                    "alumniEmploymentStatus"
                )
                : "";

const companyAgency =
    currentlyEmployed === "Yes"
        ? uppercaseValue(
            "alumniCompanyAgency",
            readUppercase
        )
        : "";
        
        const jobPosition =
            currentlyEmployed === "Yes"
                ? uppercaseValue(
                    "alumniJobPosition",
                    readUppercase
                )
                : "";


        const employmentSector =
            currentlyEmployed === "Yes"
                ? getValue(
                    "alumniEmploymentSector"
                )
                : "";


        const organizationType =
            currentlyEmployed === "Yes"
                ? getValue(
                    "alumniOrganizationType"
                )
                : "";


        const organizationOther =
            currentlyEmployed === "Yes" &&
            organizationType === "Others"
                ? uppercaseValue(
                    "alumniOrganizationOther",
                    readUppercase
                )
                : "";


        const employmentRelatedDegree =
            currentlyEmployed === "Yes"
                ? getValue(
                    "alumniEmploymentRelatedDegree"
                )
                : "";


        /* =====================================================
           FIRST JOB AFTER GRADUATION
        ===================================================== */

        const timeToFirstJob =
            getValue(
                "alumniTimeToFirstJob"
            );


        /* =====================================================
           RETURN FORM DATA
        ===================================================== */

        return {

            /* Privacy */

            privacyAcknowledgement,
            privacyConsent,
            consentDate,


            /* Graduate Profile */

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


            /* Address */

            addressType,
            presentAddress,

            ...address,


            /* Licensure */

            civilServiceTaken,
            civilServiceType,

            boardExamTaken,
            boardExam,


            /* Employment */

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


            /* First Job */

            timeToFirstJob

        };

    }


    /* =========================================================
       INITIALIZE PUBLIC ALUMNI FORM
    ========================================================= */

    function initialize() {

        const openButton =
            document.getElementById(
                "openAlumniPublicForm"
            );

        const backButton =
            document.getElementById(
                "backToLoginFromAlumniForm"
            );

        const deliveryUnitSelect =
            document.getElementById(
                "alumniPublicDeliveryUnit"
            );

        const resetButton =
            document.getElementById(
                "resetAlumniPublicForm"
            );


        openButton
            ?.addEventListener(
                "click",
                showPublicAlumniFormPage
            );


        backButton
            ?.addEventListener(
                "click",
                closePublicAlumniFormPage
            );


        deliveryUnitSelect
            ?.addEventListener(
                "change",
                populatePublicAlumniPrograms
            );


        resetButton
            ?.addEventListener(
                "click",
                () => {

                    setTimeout(
                        resetPublicAlumniForm,
                        0
                    );

                }
            );


        /* =====================================================
           CIVIL STATUS
        ===================================================== */

        document
            .getElementById(
                "alumniCivilStatus"
            )
            ?.addEventListener(
                "change",
                updateCivilStatusFields
            );


        /* =====================================================
           CIVIL SERVICE
        ===================================================== */

        document
            .getElementById(
                "alumniCivilServiceTaken"
            )
            ?.addEventListener(
                "change",
                updateCivilServiceFields
            );


        /* =====================================================
           BOARD EXAM
        ===================================================== */

        document
            .getElementById(
                "alumniBoardExamTaken"
            )
            ?.addEventListener(
                "change",
                updateBoardExamFields
            );


        /* =====================================================
           EMPLOYMENT
        ===================================================== */

        document
            .getElementById(
                "alumniCurrentlyEmployed"
            )
            ?.addEventListener(
                "change",
                updateEmploymentFields
            );


        document
            .getElementById(
                "alumniUnemploymentReason"
            )
            ?.addEventListener(
                "change",
                updateUnemploymentOtherField
            );


        document
            .getElementById(
                "alumniOrganizationType"
            )
            ?.addEventListener(
                "change",
                updateOrganizationOtherField
            );
document
    .getElementById(
        "alumniContactNumber"
    )
    ?.addEventListener(
        "input",
        event => {

            event.target.value =
                String(
                    event.target.value || ""
                )
                    .trim();

        }
    );

        /* =====================================================
           REFRESH ALUMNI RESPONSES
        ===================================================== */

        document
            .getElementById(
                "refreshAlumniResponses"
            )
            ?.addEventListener(
                "click",
                () => {

                    populateIndividualEmployabilityYears();

                    populateIndividualEmployabilityFilterOptions();

                    populateCoordinatorAlumniEmployabilityRecords();

                    populateSummaryYearOptions();

                    updateComputedEmployabilitySummary();

                }
            );


        /* =====================================================
           INITIAL DATA
        ===================================================== */

        populateDeliveryUnits();

        populatePrograms();

        populateBoardExaminations();

        initializeConditionalFields();

        setDefaultConsentDate();

    }


    /* =========================================================
       SHOW PUBLIC ALUMNI PAGE
    ========================================================= */

    function showPage() {

        document
            .getElementById(
                "loginPage"
            )
            ?.classList
            .add(
                "hidden"
            );


        document
            .getElementById(
                "app"
            )
            ?.classList
            .add(
                "hidden"
            );


        document
            .getElementById(
                "publicAlumniFormPage"
            )
            ?.classList
            .remove(
                "hidden"
            );


        populateDeliveryUnits();

        populatePrograms();

        populateBoardExaminations();


        const countryMode =
            document.getElementById(
                "alumniCountry"
            );


        if (
            countryMode &&
            !countryMode.value
        ) {

            countryMode.value =
                "PHILIPPINES";

        }


        toggleAlumniAddressMode();


        if (
            countryMode?.value ===
            "OTHER"
        ) {

            loadInternationalCountries();

        } else {

            loadPhilippineProvinces();

        }


        initializeConditionalFields();

        setDefaultConsentDate();


        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    }


    /* =========================================================
       CLOSE PUBLIC ALUMNI PAGE
    ========================================================= */

    function closePage() {

        document
            .getElementById(
                "publicAlumniFormPage"
            )
            ?.classList
            .add(
                "hidden"
            );


        document
            .getElementById(
                "app"
            )
            ?.classList
            .add(
                "hidden"
            );


        document
            .getElementById(
                "loginPage"
            )
            ?.classList
            .remove(
                "hidden"
            );


        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    }


    /* =========================================================
       RESET PUBLIC ALUMNI FORM
    ========================================================= */

    function reset() {

        document
            .getElementById(
                "alumniPublicForm"
            )
            ?.reset();


        const deliveryUnit =
            document.getElementById(
                "alumniPublicDeliveryUnit"
            );


        if (deliveryUnit) {

            deliveryUnit.value =
                "";

        }


        const program =
            document.getElementById(
                "alumniProgram"
            );


        if (program) {

            program.innerHTML =
                `<option value="">Select Program</option>`;

            program.disabled =
                true;

        }


        /* =====================================================
           RESET ADDRESS
        ===================================================== */

        setSelectValue(
            "alumniCountry",
            "PHILIPPINES"
        );


        toggleAlumniAddressMode();

        resetPhilippineAddressDropdowns();

        loadPhilippineProvinces();

        clearInternationalAddressFields();

        setInputValue(
            "alumniZipCode",
            ""
        );


        /* =====================================================
           RESET CONDITIONAL FIELDS
        ===================================================== */

        initializeConditionalFields();

        populateBoardExaminations();

        setDefaultConsentDate();

    }


    /* =========================================================
       DELIVERY UNITS
    ========================================================= */

    function populateDeliveryUnits() {

        const select =
            document.getElementById(
                "alumniPublicDeliveryUnit"
            );


        if (!select) {
            return;
        }


        const previous =
            select.value;


        select.innerHTML =
            `<option value="">Select College / Delivery Unit</option>`;


        DELIVERY_UNITS
            .forEach(
                unit => {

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

                }
            );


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
       PROGRAMS
    ========================================================= */

    function populatePrograms() {

        const deliveryUnitSelect =
            document.getElementById(
                "alumniPublicDeliveryUnit"
            );


        const programSelect =
            document.getElementById(
                "alumniProgram"
            );


        if (!programSelect) {
            return;
        }


        const previous =
            programSelect.value;


        programSelect.innerHTML =
            `<option value="">Select Program</option>`;


        const unit =
            getDeliveryUnit(
                deliveryUnitSelect?.value ||
                ""
            );


        if (!unit) {

            programSelect.disabled =
                true;

            return;

        }


        unit.programs
            .forEach(
                program => {

                    const option =
                        document.createElement(
                            "option"
                        );

                    option.value =
                        program;

                    option.textContent =
                        program;

                    programSelect.appendChild(
                        option
                    );

                }
            );


        programSelect.disabled =
            false;


        if (
            unit.programs.includes(
                previous
            )
        ) {

            programSelect.value =
                previous;

        }

    }


    /* =========================================================
   BOARD EXAMINATION LIST
========================================================= */

function populateBoardExaminations() {

    const select =
        document.getElementById(
            "alumniBoardExam"
        );

    if (!select) {
        return;
    }


    const previous =
        select.value;


    const boardExaminations = [

        "Aeronautical Engineers Licensure Examination",
        "Agricultural and Biosystems Engineers Licensure Examination",
        "Agriculturists Licensure Examination",
        "Licensure Examination for Architects",
        "Certified Public Accountants Licensure Examination",

        "Chemical Engineers Licensure Examination",
        "Chemists Licensure Examination",
        "Chemical Technicians Licensure Examination",
        "Civil Engineers Licensure Examination",
        "Licensure Examination for Criminologists",
        "Customs Brokers Licensure Examination",

        "Dentists Licensure Examination",
        "Dental Hygienists Licensure Examination",
        "Dental Technologists Licensure Examination",

        "Registered Electrical Engineers Licensure Examination",
        "Registered Master Electricians Licensure Examination",
        "Electronics Engineers Licensure Examination",
        "Electronics Technicians Licensure Examination",
        "Environmental Planners Licensure Examination",

        "Fisheries Professionals Licensure Examination",
        "Professional Food Technologists Licensure Examination",
        "Professional Foresters Licensure Examination",

        "Geodetic Engineers Licensure Examination",
        "Geologists Licensure Examination",
        "Guidance Counselors Licensure Examination",

        "Licensure Examination for Interior Designers",
        "Landscape Architects Licensure Examination",
        "Librarians Licensure Examination",

        "Master Plumbers Licensure Examination",
        "Mechanical Engineers Licensure Examination",
        "Certified Plant Mechanics Licensure Examination",
        "Medical Technologists Licensure Examination",
        "Physicians Licensure Examination",
        "Metallurgical Engineers Licensure Examination",
        "Midwives Licensure Examination",
        "Mining Engineers Licensure Examination",

        "Naval Architects Licensure Examination",
        "Nurses Licensure Examination",
        "Nutritionists-Dietitians Licensure Examination",

        "Optometrists Licensure Examination",
        "Occupational Therapists Licensure Examination",

        "Pharmacists Licensure Examination",
        "Physical Therapists Licensure Examination",
        "Licensure Examination for Professional Teachers",
        "Psychologists Licensure Examination",
        "Psychometricians Licensure Examination",

        "Radiologic Technologists Licensure Examination",
        "X-Ray Technologists Licensure Examination",
        "Real Estate Appraisers Licensure Examination",
        "Real Estate Brokers Licensure Examination",
        "Real Estate Consultants Licensure Examination",
        "Respiratory Therapists Licensure Examination",

        "Sanitary Engineers Licensure Examination",
        "Social Workers Licensure Examination",
        "Speech-Language Pathologists Licensure Examination",

        "Veterinarians Licensure Examination"

    ];


    select.innerHTML =
        `<option value="">Select Board Examination</option>`;


    boardExaminations.forEach(
        exam => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                exam;

            option.textContent =
                exam;

            select.appendChild(
                option
            );

        }
    );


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
       CIVIL STATUS CONDITIONAL FIELD
    ========================================================= */

    function updateCivilStatusFields() {

        const civilStatus =
            getValue(
                "alumniCivilStatus"
            );


        const showOther =
            civilStatus ===
            "Others";


        showElement(
            "alumniCivilStatusOtherGroup",
            showOther
        );


        setRequired(
            "alumniCivilStatusOther",
            showOther
        );


        if (!showOther) {

            setInputValue(
                "alumniCivilStatusOther",
                ""
            );

        }

    }


    /* =========================================================
       CIVIL SERVICE CONDITIONAL FIELD
    ========================================================= */

    function updateCivilServiceFields() {

        const value =
            getValue(
                "alumniCivilServiceTaken"
            );


        const show =
            value ===
            "Yes";


        showElement(
            "alumniCivilServiceTypeGroup",
            show
        );


        setRequired(
            "alumniCivilServiceType",
            show
        );


        if (!show) {

            setSelectValue(
                "alumniCivilServiceType",
                ""
            );

        }

    }


    /* =========================================================
       BOARD EXAM CONDITIONAL FIELD
    ========================================================= */

    function updateBoardExamFields() {

        const value =
            getValue(
                "alumniBoardExamTaken"
            );


        const show =
            value ===
            "Yes";


        showElement(
            "alumniBoardExamGroup",
            show
        );


        setRequired(
            "alumniBoardExam",
            show
        );


        if (show) {

            populateBoardExaminations();

        } else {

            setSelectValue(
                "alumniBoardExam",
                ""
            );

        }

    }


    /* =========================================================
       EMPLOYMENT CONDITIONAL FIELDS
    ========================================================= */

    function updateEmploymentFields() {

        const currentlyEmployed =
            getValue(
                "alumniCurrentlyEmployed"
            );


        const employed =
            currentlyEmployed ===
            "Yes";


        const unemployed =
            currentlyEmployed ===
            "No";


        showElement(
            "alumniEmployedFields",
            employed
        );


        showElement(
            "alumniNotEmployedFields",
            unemployed
        );


        /* =====================================================
           EMPLOYED REQUIRED FIELDS
        ===================================================== */

        setRequired(
            "alumniEmploymentStatus",
            employed
        );

        setRequired(
    "alumniCompanyAgency",
    employed
);

        setRequired(
            "alumniJobPosition",
            employed
        );

        setRequired(
            "alumniEmploymentSector",
            employed
        );

        setRequired(
            "alumniOrganizationType",
            employed
        );

        setRequired(
            "alumniEmploymentRelatedDegree",
            employed
        );


        /* =====================================================
           NOT EMPLOYED REQUIRED FIELD
        ===================================================== */

        setRequired(
            "alumniUnemploymentReason",
            unemployed
        );


        if (!employed) {

            setSelectValue(
                "alumniEmploymentStatus",
                ""
            );

            setInputValue(
    "alumniCompanyAgency",
    ""
);

            setInputValue(
                "alumniJobPosition",
                ""
            );

            setSelectValue(
                "alumniEmploymentSector",
                ""
            );

            setSelectValue(
                "alumniOrganizationType",
                ""
            );

            setSelectValue(
                "alumniEmploymentRelatedDegree",
                ""
            );

            setInputValue(
                "alumniOrganizationOther",
                ""
            );

        }


        if (!unemployed) {

            setSelectValue(
                "alumniUnemploymentReason",
                ""
            );

            setInputValue(
                "alumniUnemploymentOther",
                ""
            );

        }


        updateUnemploymentOtherField();

        updateOrganizationOtherField();

    }


    /* =========================================================
       UNEMPLOYMENT OTHER
    ========================================================= */

    function updateUnemploymentOtherField() {

        const show =
            (
                getValue(
                    "alumniCurrentlyEmployed"
                ) ===
                "No" &&

                getValue(
                    "alumniUnemploymentReason"
                ) ===
                "Others"
            );


        showElement(
            "alumniUnemploymentOtherGroup",
            show
        );


        setRequired(
            "alumniUnemploymentOther",
            show
        );


        if (!show) {

            setInputValue(
                "alumniUnemploymentOther",
                ""
            );

        }

    }


    /* =========================================================
       ORGANIZATION OTHER
    ========================================================= */

    function updateOrganizationOtherField() {

        const show =
            (
                getValue(
                    "alumniCurrentlyEmployed"
                ) ===
                "Yes" &&

                getValue(
                    "alumniOrganizationType"
                ) ===
                "Others"
            );


        showElement(
            "alumniOrganizationOtherGroup",
            show
        );


        setRequired(
            "alumniOrganizationOther",
            show
        );


        if (!show) {

            setInputValue(
                "alumniOrganizationOther",
                ""
            );

        }

    }


    /* =========================================================
       INITIALIZE CONDITIONAL FIELDS
    ========================================================= */

    function initializeConditionalFields() {

        updateCivilStatusFields();

        updateCivilServiceFields();

        updateBoardExamFields();

        updateEmploymentFields();

        updateUnemploymentOtherField();

        updateOrganizationOtherField();

    }


    /* =========================================================
       DEFAULT CONSENT DATE
    ========================================================= */

    function setDefaultConsentDate() {

        const consentDate =
            document.getElementById(
                "alumniConsentDate"
            );


        if (!consentDate) {
            return;
        }


        const today =
            new Date();


        const year =
            today.getFullYear();


        const month =
            String(
                today.getMonth() + 1
            )
                .padStart(
                    2,
                    "0"
                );


        const day =
            String(
                today.getDate()
            )
                .padStart(
                    2,
                    "0"
                );


        consentDate.value =
            `${year}-${month}-${day}`;


        consentDate.readOnly =
            true;

    }


    /* =========================================================
       PUBLIC API
    ========================================================= */

    window.AlumniPublicForm =
        Object.freeze({

            collect,

            initialize,

            showPage,

            closePage,

            reset,

            populateDeliveryUnits,

            populatePrograms,

            populateBoardExaminations,

            updateCivilStatusFields,

            updateCivilServiceFields,

            updateBoardExamFields,

            updateEmploymentFields,

            updateUnemploymentOtherField,

            updateOrganizationOtherField

        });

})();
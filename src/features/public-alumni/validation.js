(function () {

    /* =========================================================
       NORMALIZE TEXT
    ========================================================= */

    function normalize(value) {

        return String(
            value ?? ""
        )
            .trim()
            .toLowerCase()
            .replace(
                /\s+/g,
                " "
            );

    }



    /* =========================================================
       FIND DUPLICATE PUBLIC ALUMNI RESPONSE
    ========================================================= */

    function findDuplicateResponse(
        records,
        data
    ) {

        if (
            !Array.isArray(records) ||
            !data
        ) {

            return null;

        }



        /* =====================================================
           LEGACY ALUMNI / STUDENT REFERENCE CHECK

           Retained for compatibility with older alumni records.
           New form does not require this field anymore.
        ===================================================== */

        const alumniReference =
            normalize(
                data.alumniReference
            );


        if (alumniReference) {

            const duplicateByReference =
                records.some(
                    record => {

                        const existingReference =
                            normalize(
                                record.alumniReference ||
                                record.studentNumber ||
                                ""
                            );


                        return (
                            existingReference &&
                            existingReference ===
                            alumniReference
                        );

                    }
                );


            if (duplicateByReference) {

                return "reference";

            }

        }



        /* =====================================================
           NEW FORM IDENTITY CHECK

           Full Name is OPTIONAL.

           Therefore:
           - If Full Name is blank, identity duplicate checking
             is skipped.
           - No Date of Birth comparison is required anymore.
        ===================================================== */

        const fullName =
            normalize(
                data.fullName
            );


        if (!fullName) {

            return null;

        }



        const deliveryUnit =
            normalize(
                data.deliveryUnit
            );


        const program =
            normalize(
                data.program
            );


        const year =
            Number(
                data.year
            );



        const duplicateByIdentity =
            records.some(
                record => {

                    const recordName =
                        normalize(
                            record.fullName
                        );


                    const recordDeliveryUnit =
                        normalize(
                            record.deliveryUnit
                        );


                    const recordProgram =
                        normalize(
                            record.program
                        );


                    const recordYear =
                        Number(
                            record.year ??
                            record.graduationYear
                        );


                    return (
                        recordName ===
                            fullName &&

                        recordDeliveryUnit ===
                            deliveryUnit &&

                        recordProgram ===
                            program &&

                        recordYear ===
                            year
                    );

                }
            );



        if (duplicateByIdentity) {

            return "identity";

        }



        return null;

    }



    /* =========================================================
       PUBLIC API
    ========================================================= */

    window.AlumniPublicValidation =
        Object.freeze({

            findDuplicateResponse

        });

})();
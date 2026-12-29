(function () {
    const deliveryUnits = [
        {
            name: "College of Business and Public Administration (CBPA)",
            programs: [
                "Bachelor of Science in Hospitality Management",
                "Bachelor of Science in Accountancy",
                "Bachelor of Science in Office Administration",
                "Bachelor of Science in Entrepreneurship",
                "Bachelor of Science in Business Administration Major in Business Economics",
                "Bachelor of Science in Business Administration Major in Marketing Management",
                "Bachelor of Science in Business Administration Major in Human Resource Management",
                "Bachelor of Science in Business Administration Major in Financial Management"
            ]
        },
        {
            name: "College of Education (COEd)",
            programs: [
                "Bachelor of Secondary Education Major in English",
                "Bachelor of Secondary Education Major in Filipino",
                "Bachelor of Secondary Education Major in Mathematics",
                "Bachelor of Secondary Education Major in Science",
                "Bachelor of Secondary Education Major in Social Studies",
                "Bachelor of Secondary Education Major in Technology and Livelihood Education",
                "Bachelor of Physical Education"
            ]
        },
        {
            name: "College of Engineering (COEng)",
            programs: [
                "Bachelor of Science in Civil Engineering",
                "Bachelor of Science in Electrical Engineering",
                "Bachelor of Science in Mechanical Engineering"
            ]
        },
        {
            name: "College of Arts and Sciences (CAS)",
            programs: [
                "Bachelor of Science in Development Communication",
                "Bachelor of Science in Applied Mathematics",
                "Bachelor of Science in Psychology",
                "Bachelor of Science in Biology",
                "Bachelor of Arts in English Language Studies",
                "Bachelor of Arts in Sociology"
            ]
        },
        {
            name: "College of Agriculture and Natural Resources (CANR)",
            programs: [
                "Bachelor of Science in Agriculture Major in Crop Science",
                "Bachelor of Science in Agriculture Major in Animal Science",
                "Bachelor of Science in Environmental Science",
                "Bachelor of Science in Agricultural Biosystems Engineering"
            ]
        },
        {
            name: "College of Fisheries, Aquatic Sciences, and Technology (CFAST)",
            programs: [
                "Bachelor of Science in Fisheries"
            ]
        },
        {
            name: "College of Computing and Multimedia Studies (CCMS)",
            programs: [
                "Bachelor of Science in Information Systems",
                "Bachelor of Science in Information Technology",
                "Master in Information Technology"
            ]
        },
        {
            name: "College of Trades and Technology (COTT)",
            programs: [
                "Bachelor of Technical-Vocational Teacher Education Major in Garments and Fashion Design",
                "Bachelor of Technical-Vocational Teacher Education Major in Food and Service Management",
                "Bachelor of Technical-Vocational Teacher Education Major in Automotive Technology",
                "Bachelor of Technical-Vocational Teacher Education Major in Electrical Technology",
                "Bachelor of Science in Industrial Technology Major in Electrical Technology",
                "Bachelor of Science in Industrial Technology Major in Computer Technology",
                "Bachelor of Science in Industrial Technology Major in Electronics Technology",
                "Bachelor of Secondary Education Major in English",
                "Bachelor of Secondary Education Major in Mathematics"
            ]
        },
        {
            name: "Entienza Campus (EC)",
            programs: [
                "Bachelor of Elementary Education",
                "Bachelor of Science in Entrepreneurship"
            ]
        },
        {
            name: "Graduate School (GS)",
            programs: [
                "Doctor in Business Administration",
                "Doctor in Public Administration",
                "Doctor of Education",
                "Master in Business Administration",
                "Master in Public Administration",
                "Master in Management Major in Education Planning and Management",
                "Master in Management Major in Human Resource Management",
                "Master of Arts in Education Major in Educational Leadership and Management",
                "Master of Arts in Education Major in Teaching Filipino Language"
            ]
        }
    ];

    window.AlumniData = window.AlumniData || {};
    // The list above is the starting point. The Head's saved list (see units.js) replaces it.
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem("alumniUnits")); } catch (error) { /* keep the defaults */ }
    window.AlumniData.deliveryUnits = Object.freeze(Array.isArray(saved) && saved.length ? saved : deliveryUnits);
})();

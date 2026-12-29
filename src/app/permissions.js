(function () {
   const headPages = Object.freeze([
        "manageUnits",
    "headDashboard",
    "monitoringMatrix",
    "headEngagement",
    "headEmployability",
    "coordinatorManagement"
]);

    const coordinatorPages = Object.freeze([
        "coordinatorHome",
        "submitEmployability",
        "submitEngagement",
        "submissionHistory"
    ]);

    function isHeadPage(pageId) {
        return headPages.includes(pageId);
    }

    function isCoordinatorOnlyPage(pageId) {
        return coordinatorPages.includes(pageId);
    }

    function canAccess(user, pageId) {
        if (!user) {
            return false;
        }

        if (user.role === "head") {
            return !isCoordinatorOnlyPage(pageId);
        }

        if (user.role === "coordinator") {
            return !isHeadPage(pageId);
        }

        return false;
    }

    window.AlumniPermissions = Object.freeze({
        headPages,
        coordinatorPages,
        isHeadPage,
        isCoordinatorOnlyPage,
        canAccess
    });
})();

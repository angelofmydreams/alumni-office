(function () {
    function getVisiblePage() {
        return Array.from(
            document.querySelectorAll(".page-section")
        ).find(section => !section.classList.contains("hidden")) || null;
    }

    function refreshVisiblePage(refreshPage) {
        const visiblePage = getVisiblePage();
        if (visiblePage && typeof refreshPage === "function") {
            refreshPage(visiblePage.id);
        }
    }

    window.AlumniRouter = Object.freeze({
        getVisiblePage,
        refreshVisiblePage
    });
})();

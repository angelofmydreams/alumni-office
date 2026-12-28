(function () {
    function setText(id, value) {
        AlumniDom.setText(id, value);
    }

    function setInputValue(id, value) {
        AlumniDom.setInputValue(id, value);
    }

    function getNumberValue(id) {
        const value = Number(document.getElementById(id)?.value);
        return Number.isFinite(value) ? value : 0;
    }

    function numberOrZero(value) {
        const number = Number(value);
        return Number.isFinite(number) ? number : 0;
    }

    function getInitials(name) {
        if (!name) return "U";

        return String(name)
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
            .join("");
    }

    function generateId(prefix = "ID") {
        return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }

    function compareSubmissionDates(a, b) {
        return new Date(b.dateSubmitted || 0) - new Date(a.dateSubmitted || 0);
    }

    function formatDate(value) {
        return AlumniFormatting.formatDate(value);
    }

    function formatDateOnly(value) {
        return AlumniFormatting.formatDateOnly(value);
    }

    function escapeHTML(value) {
        return AlumniHtml.escape(value);
    }

    window.AlumniUtils = Object.freeze({
        setText,
        setInputValue,
        getNumberValue,
        numberOrZero,
        getInitials,
        generateId,
        compareSubmissionDates,
        formatDate,
        formatDateOnly,
        escapeHTML
    });

    window.setText = setText;
    window.setInputValue = setInputValue;
    window.getNumberValue = getNumberValue;
    window.numberOrZero = numberOrZero;
    window.getInitials = getInitials;
    window.generateId = generateId;
    window.compareSubmissionDates = compareSubmissionDates;
    window.formatDate = formatDate;
    window.formatDateOnly = formatDateOnly;
    window.escapeHTML = escapeHTML;
})();
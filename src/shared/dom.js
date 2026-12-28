(function () {
    function setText(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value ?? "";
        }
    }

    function setInputValue(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.value = value ?? "";
        }
    }

    function setRequired(elementId, required) {
        const element = document.getElementById(elementId);
        if (element) {
            element.required = Boolean(required);
        }
    }

    function setSelectValue(elementId, value) {
        const element = document.getElementById(elementId);
        if (element && element.tagName === "SELECT") {
            element.value = value ?? "";
        }
    }

    window.AlumniDom = Object.freeze({
        setText,
        setInputValue,
        setRequired,
        setSelectValue
    });
})();

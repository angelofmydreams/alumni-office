/* Days, hours and minutes are picked, so every survey records the duration the same way. */
document.addEventListener("DOMContentLoaded", () => {
    const hidden = document.getElementById("surveyTransactionDuration");
    const picks = [...document.querySelectorAll("[data-duration]")];
    const update = () => {
        hidden.value = picks.filter(p => Number(p.value))
            .map(p => `${p.value} ${p.dataset.duration}${p.value === "1" ? "" : "s"}`).join(" ");
        picks.at(-1).setCustomValidity(hidden.value ? "" : "Choose how long the transaction took.");
    };
    picks.forEach(p => p.addEventListener("change", update));
    hidden.form.addEventListener("reset", () => setTimeout(update));
    update();
});

/* Covers the login page while the app reloads itself with a new college list. */
if (sessionStorage.getItem("alumniReload")) {
    document.documentElement.classList.add("units-reloading");
    setTimeout(() => document.documentElement.classList.remove("units-reloading"), 10000);
}

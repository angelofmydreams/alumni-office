(function () {
    const keys = Object.freeze({
        accounts: "alumniAccounts",
        submissions: "alumniSubmissions",
        documents: "alumniDocuments",
        employabilityRecords: "alumniEmployabilityRecords",
        philippineAddressCache: "alumniPhilippineAddressCacheV2",
        worldAddressCache: "alumniWorldAddressCacheV1",
        currentUser: "alumniCurrentUser"
    });

    function read(key, fallback) {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
    }

    function write(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    function remove(key) {
        localStorage.removeItem(key);
    }

    window.AlumniStorage = Object.freeze({
        keys,
        read,
        write,
        remove
    });
})();

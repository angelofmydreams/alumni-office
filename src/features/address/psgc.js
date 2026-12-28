(function () {
    const baseUrl = "https://psgc.cloud/api/v2";

    async function fetchCollection(url) {
        const response = await fetch(url, {
            headers: {
                Accept: "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(
                `PSGC request failed with status ${response.status}.`
            );
        }

        const payload = await response.json();
        if (Array.isArray(payload)) {
            return payload;
        }

        return Array.isArray(payload?.data)
            ? payload.data
            : [];
    }

    window.AlumniAddressApis = window.AlumniAddressApis || {};
    window.AlumniAddressApis.psgc = Object.freeze({
        baseUrl,
        fetchCollection
    });
})();

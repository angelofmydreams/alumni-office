(function () {
    const baseUrl = "https://countriesnow.space/api/v0.1/countries";

    async function fetchCountriesWithStates() {
        const response = await fetch(`${baseUrl}/states`, {
            headers: {
                Accept: "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(
                `Country reference request failed with status ${response.status}.`
            );
        }

        const payload = await response.json();
        return Array.isArray(payload?.data)
            ? payload.data
            : [];
    }

    async function fetchCities(url, body) {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json"
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            throw new Error(
                `International city request failed with status ${response.status}.`
            );
        }

        const payload = await response.json();
        if (payload?.error === true) {
            throw new Error(
                String(
                    payload?.msg ||
                    "International address request failed."
                )
            );
        }

        const cities = Array.isArray(payload?.data)
            ? payload.data
            : [];

        return [...new Set(
            cities
                .map(city => String(city || "").trim().toUpperCase())
                .filter(Boolean)
        )].sort((a, b) => a.localeCompare(b));
    }

    window.AlumniAddressApis = window.AlumniAddressApis || {};
    window.AlumniAddressApis.international = Object.freeze({
        baseUrl,
        fetchCountriesWithStates,
        fetchCities
    });
})();

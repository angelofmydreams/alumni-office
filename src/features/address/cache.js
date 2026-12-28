(function () {
    function readCache(storageKey) {
        try {
            return AlumniStorage.read(storageKey, {}) || {};
        } catch {
            return {};
        }
    }

    function readPhilippine(key) {
        return readCache(
            AlumniStorage.keys.philippineAddressCache
        )[key] || null;
    }

    function writePhilippine(key, value) {
        const cache = readCache(
            AlumniStorage.keys.philippineAddressCache
        );
        cache[key] = value;
        AlumniStorage.write(
            AlumniStorage.keys.philippineAddressCache,
            cache
        );
    }

    function readWorld(key) {
        const cache = readCache(
            AlumniStorage.keys.worldAddressCache
        );
        return Object.prototype.hasOwnProperty.call(cache, key)
            ? cache[key]
            : null;
    }

    function writeWorld(key, value) {
        const cache = readCache(
            AlumniStorage.keys.worldAddressCache
        );
        cache[key] = value;
        AlumniStorage.write(
            AlumniStorage.keys.worldAddressCache,
            cache
        );
    }

    window.AlumniAddressCache = Object.freeze({
        readPhilippine,
        writePhilippine,
        readWorld,
        writeWorld
    });
})();

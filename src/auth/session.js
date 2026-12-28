(function () {
    function read() {
        return AlumniStorage.read(
            AlumniStorage.keys.currentUser,
            null
        );
    }

    function write(user) {
        AlumniStorage.write(
            AlumniStorage.keys.currentUser,
            user
        );
    }

    function clear() {
        AlumniStorage.remove(
            AlumniStorage.keys.currentUser
        );
    }

    window.AlumniSession = Object.freeze({
        read,
        write,
        clear
    });
})();

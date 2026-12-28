(function () {
    const state = {
        currentUser: null,
        accounts: [],
        submissions: [],
        documents: [],
        notificationTimer: null,
        alumniEmployabilityRecords: [],
        editingAlumniEmployabilityId: null
    };

    function snapshot() {
        return {
            currentUser: state.currentUser,
            accounts: state.accounts,
            submissions: state.submissions,
            documents: state.documents,
            notificationTimer: state.notificationTimer,
            alumniEmployabilityRecords: state.alumniEmployabilityRecords,
            editingAlumniEmployabilityId: state.editingAlumniEmployabilityId
        };
    }

    function replace(nextState) {
        Object.assign(state, nextState || {});
        return state;
    }

    window.AlumniAppState = Object.freeze({
        state,
        snapshot,
        replace
    });
})();

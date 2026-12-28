/* =========================================================
   APPLICATION STATE
========================================================= */

let currentUser = null;
let accounts = [];
let submissions = [];
let documents = [];
let notificationTimer = null;

function syncApplicationState() {
    AlumniAppState.replace({
        currentUser,
        accounts,
        submissions,
        documents,
        notificationTimer,
        alumniEmployabilityRecords,
        editingAlumniEmployabilityId
    });
}

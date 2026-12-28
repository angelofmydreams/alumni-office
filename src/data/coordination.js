/* =========================================================
   LOCAL STORAGE COORDINATION
========================================================= */

function loadData() {

    try {

        accounts =
            AlumniStorage.read(
                AlumniStorage.keys.accounts,
                []
            ) || [];

        submissions =
            AlumniStorage.read(
                AlumniStorage.keys.submissions,
                []
            ) || [];

        documents =
            AlumniStorage.read(
                AlumniStorage.keys.documents,
                []
            ) || [];

        alumniEmployabilityRecords =
            AlumniStorage.read(
                AlumniStorage.keys.employabilityRecords,
                []
            ) || [];

    } catch (error) {

        console.error(
            "Unable to load local data:",
            error
        );

        accounts = [];
        submissions = [];
        documents = [];
        alumniEmployabilityRecords = [];

    }

    const storedAccounts =
        Array.isArray(accounts)
            ? [...accounts]
            : [];

    const rebuiltAccounts =
        DEFAULT_ACCOUNTS.map(
            defaultAccount => {

                let storedAccount =
                    storedAccounts.find(
                        account =>
                            account.id ===
                            defaultAccount.id
                    );

                if (!storedAccount) {

                    storedAccount =
                        storedAccounts.find(
                            account => {

                                if (
                                    defaultAccount.role ===
                                    "head"
                                ) {

                                    return (
                                        account.role ===
                                        "head"
                                    );

                                }

                                return (
                                    account.role ===
                                        "coordinator" &&

                                    account.deliveryUnit ===
                                        defaultAccount.deliveryUnit
                                );

                            }
                        );

                }

                return {

                    ...defaultAccount,

                    username:
                        storedAccount?.username ||
                        defaultAccount.username,

                    password:
                        storedAccount?.password ||
                        defaultAccount.password

                };

            }
        );

    const usernameMap =
        new Map();

    rebuiltAccounts.forEach(
        account => {

            const username =
                String(
                    account.username || ""
                )
                .trim()
                .toLowerCase();

            if (!username)
                return;

            if (
                !usernameMap.has(
                    username
                )
            ) {

                usernameMap.set(
                    username,
                    []
                );

            }

            usernameMap
                .get(
                    username
                )
                .push(
                    account
                );

        }
    );

    usernameMap.forEach(
        duplicateAccounts => {

            if (
                duplicateAccounts.length <=
                1
            ) {

                return;

            }

            duplicateAccounts.forEach(
                account => {

                    const defaultAccount =
                        DEFAULT_ACCOUNTS.find(
                            item =>
                                item.id ===
                                account.id
                        );

                    if (!defaultAccount)
                        return;

                    console.warn(
                        "Duplicate username repaired:",
                        account.username,
                        "→",
                        defaultAccount.username
                    );

                    account.username =
                        defaultAccount.username;

                    account.password =
                        defaultAccount.password;

                }
            );

        }
    );

    accounts =
        rebuiltAccounts;

    if (
        !Array.isArray(
            alumniEmployabilityRecords
        )
    ) {

        alumniEmployabilityRecords = [];

    }

    saveData();

}

function saveData() {

    syncApplicationState();

    try {

        AlumniStorage.write(
            AlumniStorage.keys.accounts,
            accounts
        );

        AlumniStorage.write(
            AlumniStorage.keys.submissions,
            submissions
        );

        AlumniStorage.write(
            AlumniStorage.keys.documents,
            documents
        );

        AlumniStorage.write(
            AlumniStorage.keys.employabilityRecords,
            alumniEmployabilityRecords
        );

    } catch (error) {

        console.error(
            "Unable to save local data:",
            error
        );

    }

}

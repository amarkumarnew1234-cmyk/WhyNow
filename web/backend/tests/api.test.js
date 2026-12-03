const test = require("node:test");
const assert = require("node:assert/strict");

const BASE_URL =
    process.env.WHYNOW_TEST_URL ||
    "http://localhost:3000";

test(
    "health endpoint reports healthy API",
    async () => {
        const response =
            await fetch(
                `${BASE_URL}/api/health`
            );

        assert.equal(
            response.status,
            200
        );

        const data =
            await response.json();

        assert.equal(
            data.status,
            "ok"
        );

        assert.equal(
            data.application,
            "WhyNow"
        );

        assert.equal(
            data.database.engine,
            "SQLite"
        );
    }
);

test(
    "database endpoint reports SQLite",
    async () => {
        const response =
            await fetch(
                `${BASE_URL}/api/database`
            );

        assert.equal(
            response.status,
            200
        );

        const data =
            await response.json();

        assert.equal(
            data.engine,
            "SQLite"
        );

        assert.equal(
            data.databaseFile,
            "whynow.db"
        );

        assert.ok(
            data.sessionCount >= 0
        );
    }
);

test(
    "sessions endpoint returns sessions",
    async () => {
        const response =
            await fetch(
                `${BASE_URL}/api/sessions`
            );

        assert.equal(
            response.status,
            200
        );

        const data =
            await response.json();

        assert.ok(
            Array.isArray(
                data.sessions
            )
        );

        assert.equal(
            data.count,
            data.sessions.length
        );
    }
);

test(
    "dashboard endpoint returns analytics",
    async () => {
        const response =
            await fetch(
                `${BASE_URL}/api/dashboard`
            );

        assert.equal(
            response.status,
            200
        );

        const data =
            await response.json();

        assert.equal(
            typeof data.totalSessions,
            "number"
        );

        assert.equal(
            typeof data.totalActivities,
            "number"
        );

        assert.equal(
            typeof data.averageAlignment,
            "number"
        );

        assert.equal(
            typeof data.drifts,
            "number"
        );
    }
);

test(
    "insights endpoint returns classifications",
    async () => {
        const response =
            await fetch(
                `${BASE_URL}/api/insights`
            );

        assert.equal(
            response.status,
            200
        );

        const data =
            await response.json();

        assert.ok(
            data.counts
        );

        assert.ok(
            data.percentages
        );

        assert.equal(
            typeof data.percentages.aligned,
            "number"
        );

        assert.equal(
            typeof data.percentages.drifts,
            "number"
        );
    }
);

test(
    "reports endpoint returns historical report",
    async () => {
        const response =
            await fetch(
                `${BASE_URL}/api/reports`
            );

        assert.equal(
            response.status,
            200
        );

        const data =
            await response.json();

        assert.equal(
            typeof data.totalSessions,
            "number"
        );

        assert.equal(
            typeof data.totalDurationSeconds,
            "number"
        );

        assert.equal(
            typeof data.highestAlignment,
            "number"
        );

        assert.equal(
            typeof data.lowestAlignment,
            "number"
        );
    }
);

test(
    "session create and delete lifecycle works",
    async () => {
        const createResponse =
            await fetch(
                `${BASE_URL}/api/sessions`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        intent: "Work",
                        device: "Laptop",
                        goal:
                            "Automated API Test",
                        expectedDuration: 10
                    })
                }
            );

        assert.equal(
            createResponse.status,
            201
        );

        const created =
            await createResponse.json();

        assert.equal(
            created.session.intent,
            "Work"
        );

        assert.equal(
            created.session.device,
            "Laptop"
        );

        assert.equal(
            created.session.goal,
            "Automated API Test"
        );

        const sessionId =
            created.session.id;

        const getResponse =
            await fetch(
                `${BASE_URL}/api/sessions/${sessionId}`
            );

        assert.equal(
            getResponse.status,
            200
        );

        const stored =
            await getResponse.json();

        assert.equal(
            stored.id,
            sessionId
        );

        const deleteResponse =
            await fetch(
                `${BASE_URL}/api/sessions/${sessionId}`,
                {
                    method: "DELETE"
                }
            );

        assert.equal(
            deleteResponse.status,
            200
        );

        const missingResponse =
            await fetch(
                `${BASE_URL}/api/sessions/${sessionId}`
            );

        assert.equal(
            missingResponse.status,
            404
        );
    }
);

test(
    "invalid session creation is rejected",
    async () => {
        const response =
            await fetch(
                `${BASE_URL}/api/sessions`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        goal:
                            "Invalid Test Session"
                    })
                }
            );

        assert.equal(
            response.status,
            400
        );
    }
);

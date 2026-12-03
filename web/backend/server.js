const express = require("express");
const cors = require("cors");
const path = require("path");

const {
    initializeDatabase,
    getAllSessions,
    getSessionById,
    createSession,
    deleteSession,
    getDatabaseInfo
} = require("./database/database");

const app = express();

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

/*
 * WhyNow Web Backend
 *
 * Architecture:
 *
 * Frontend
 *    |
 *    v
 * Express REST API
 *    |
 *    v
 * SQLite Database
 *
 * The original C application remains available as
 * the validated CLI/core prototype.
 */

initializeDatabase();

/* ---------------------------------------------------------
   Helper Functions
--------------------------------------------------------- */

function calculateDashboard(sessions) {
    const totalSessions = sessions.length;

    const totalActivities = sessions.reduce(
        (sum, session) =>
            sum + session.activities,
        0
    );

    const totalAligned = sessions.reduce(
        (sum, session) =>
            sum + session.aligned,
        0
    );

    const totalContextual = sessions.reduce(
        (sum, session) =>
            sum + session.contextual,
        0
    );

    const totalIntentChanges = sessions.reduce(
        (sum, session) =>
            sum + session.intentChanges,
        0
    );

    const totalDrifts = sessions.reduce(
        (sum, session) =>
            sum + session.drifts,
        0
    );

    const averageAlignment =
        totalSessions === 0
            ? 0
            : sessions.reduce(
                (sum, session) =>
                    sum + session.alignment,
                0
            ) / totalSessions;

    return {
        totalSessions,
        totalActivities,

        averageAlignment:
            Number(
                averageAlignment.toFixed(2)
            ),

        aligned: totalAligned,
        contextual: totalContextual,
        intentChanges: totalIntentChanges,
        drifts: totalDrifts,

        recentSessions: sessions
            .slice()
            .reverse()
            .slice(0, 5)
    };
}

function calculateInsights(sessions) {
    const totals = sessions.reduce(
        (result, session) => {
            result.aligned +=
                session.aligned;

            result.contextual +=
                session.contextual;

            result.intentChanges +=
                session.intentChanges;

            result.drifts +=
                session.drifts;

            return result;
        },
        {
            aligned: 0,
            contextual: 0,
            intentChanges: 0,
            drifts: 0
        }
    );

    const classifiedActivities =
        totals.aligned +
        totals.contextual +
        totals.intentChanges +
        totals.drifts;

    const percentage = (value) =>
        classifiedActivities === 0
            ? 0
            : Number(
                (
                    (
                        value /
                        classifiedActivities
                    ) *
                    100
                ).toFixed(2)
            );

    return {
        totalClassifiedActivities:
            classifiedActivities,

        counts: totals,

        percentages: {
            aligned:
                percentage(
                    totals.aligned
                ),

            contextual:
                percentage(
                    totals.contextual
                ),

            intentChanges:
                percentage(
                    totals.intentChanges
                ),

            drifts:
                percentage(
                    totals.drifts
                )
        }
    };
}

function calculateReport(sessions) {
    const totalDurationSeconds =
        sessions.reduce(
            (sum, session) =>
                sum +
                session.durationSeconds,
            0
        );

    const highestAlignment =
        sessions.length === 0
            ? 0
            : Math.max(
                ...sessions.map(
                    (session) =>
                        session.alignment
                )
            );

    const lowestAlignment =
        sessions.length === 0
            ? 0
            : Math.min(
                ...sessions.map(
                    (session) =>
                        session.alignment
                )
            );

    const averageAlignment =
        sessions.length === 0
            ? 0
            : sessions.reduce(
                (sum, session) =>
                    sum +
                    session.alignment,
                0
            ) / sessions.length;

    return {
        totalSessions:
            sessions.length,

        totalDurationSeconds,

        averageAlignment:
            Number(
                averageAlignment.toFixed(2)
            ),

        highestAlignment,
        lowestAlignment
    };
}

/* ---------------------------------------------------------
   Health
--------------------------------------------------------- */

app.get(
    "/api/health",
    (req, res) => {
        res.json({
            status: "ok",
            application: "WhyNow",
            service: "WhyNow Web API",
            version: "1.1.0",

            database:
                getDatabaseInfo(),

            timestamp:
                new Date().toISOString()
        });
    }
);

/* ---------------------------------------------------------
   Sessions
--------------------------------------------------------- */

app.get(
    "/api/sessions",
    (req, res) => {
        const sessions =
            getAllSessions();

        res.json({
            count: sessions.length,
            sessions
        });
    }
);

app.get(
    "/api/sessions/:id",
    (req, res) => {
        const sessionId =
            Number(req.params.id);

        const session =
            getSessionById(
                sessionId
            );

        if (!session) {
            return res
                .status(404)
                .json({
                    error:
                        "Session not found"
                });
        }

        return res.json(session);
    }
);

app.post(
    "/api/sessions",
    (req, res) => {
        const {
            intent,
            device,
            goal,
            expectedDuration
        } = req.body;

        if (!intent || !device) {
            return res
                .status(400)
                .json({
                    error:
                        "Intent and device are required"
                });
        }

        const session =
            createSession({
                intent,
                device,
                goal,
                expectedDuration
            });

        return res
            .status(201)
            .json({
                message:
                    "Session created successfully",

                session
            });
    }
);

app.delete(
    "/api/sessions/:id",
    (req, res) => {
        const sessionId =
            Number(req.params.id);

        const deleted =
            deleteSession(
                sessionId
            );

        if (!deleted) {
            return res
                .status(404)
                .json({
                    error:
                        "Session not found"
                });
        }

        return res.json({
            message:
                "Session deleted successfully",

            sessionId
        });
    }
);

/* ---------------------------------------------------------
   Dashboard
--------------------------------------------------------- */

app.get(
    "/api/dashboard",
    (req, res) => {
        const sessions =
            getAllSessions();

        res.json(
            calculateDashboard(
                sessions
            )
        );
    }
);

/* ---------------------------------------------------------
   Behaviour Insights
--------------------------------------------------------- */

app.get(
    "/api/insights",
    (req, res) => {
        const sessions =
            getAllSessions();

        res.json(
            calculateInsights(
                sessions
            )
        );
    }
);

/* ---------------------------------------------------------
   Historical Report
--------------------------------------------------------- */

app.get(
    "/api/reports",
    (req, res) => {
        const sessions =
            getAllSessions();

        res.json(
            calculateReport(
                sessions
            )
        );
    }
);

/* ---------------------------------------------------------
   Database Information
--------------------------------------------------------- */

app.get(
    "/api/database",
    (req, res) => {
        res.json(
            getDatabaseInfo()
        );
    }
);

/* ---------------------------------------------------------
   API Information
--------------------------------------------------------- */

app.get(
    "/api",
    (req, res) => {
        res.json({
            application: "WhyNow",

            description:
                "Intent-Activity Alignment and Digital Behaviour Awareness API",

            architecture: {
                frontend:
                    "HTML, CSS and JavaScript",

                backend:
                    "Node.js and Express",

                database:
                    "SQLite"
            },

            endpoints: [
                "GET /api/health",
                "GET /api/database",
                "GET /api/dashboard",
                "GET /api/sessions",
                "GET /api/sessions/:id",
                "POST /api/sessions",
                "DELETE /api/sessions/:id",
                "GET /api/insights",
                "GET /api/reports"
            ]
        });
    }
);

/* ---------------------------------------------------------
   Frontend Hosting
--------------------------------------------------------- */

const frontendPath =
    path.join(
        __dirname,
        "../frontend"
    );

app.use(
    express.static(
        frontendPath
    )
);

app.get(
    "/{*splat}",
    (req, res) => {
        res.sendFile(
            path.join(
                frontendPath,
                "index.html"
            )
        );
    }
);

/* ---------------------------------------------------------
   Start Server
--------------------------------------------------------- */

app.listen(
    PORT,
    () => {
        console.log(
            "========================================"
        );

        console.log(
            "          WhyNow Web Application"
        );

        console.log(
            "========================================"
        );

        console.log(
            `Server   : http://localhost:${PORT}`
        );

        console.log(
            "Backend  : Node.js + Express"
        );

        console.log(
            "Database : SQLite"
        );

        console.log(
            "Frontend : HTML + CSS + JavaScript"
        );

        console.log(
            "========================================"
        );
    }
);
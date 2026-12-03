const path = require("path");
const Database = require("better-sqlite3");

const databasePath = path.join(
    __dirname,
    "whynow.db"
);

const db = new Database(databasePath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

function initializeDatabase() {
    db.exec(`
        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            intent TEXT NOT NULL,
            device TEXT NOT NULL,
            goal TEXT NOT NULL DEFAULT 'No specific goal',

            expected_duration INTEGER NOT NULL DEFAULT 0,
            duration_seconds INTEGER NOT NULL DEFAULT 0,

            aligned INTEGER NOT NULL DEFAULT 0,
            contextual INTEGER NOT NULL DEFAULT 0,
            intent_changes INTEGER NOT NULL DEFAULT 0,
            drifts INTEGER NOT NULL DEFAULT 0,

            activities INTEGER NOT NULL DEFAULT 0,

            alignment REAL NOT NULL DEFAULT 0,

            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    `);

    seedInitialSessions();
}

function seedInitialSessions() {
    const result = db
        .prepare(
            `
            SELECT COUNT(*) AS count
            FROM sessions
            `
        )
        .get();

    if (result.count > 0) {
        return;
    }

    const insert = db.prepare(`
        INSERT INTO sessions (
            id,
            intent,
            device,
            goal,
            expected_duration,
            duration_seconds,
            aligned,
            contextual,
            intent_changes,
            drifts,
            activities,
            alignment
        )
        VALUES (
            @id,
            @intent,
            @device,
            @goal,
            @expectedDuration,
            @durationSeconds,
            @aligned,
            @contextual,
            @intentChanges,
            @drifts,
            @activities,
            @alignment
        )
    `);

    const seed = db.transaction(() => {
        insert.run({
            id: 2,
            intent: "Study",
            device: "Laptop",
            goal:
                "Prepare WhyNow Project Presentation",
            expectedDuration: 30,
            durationSeconds: 233,
            aligned: 1,
            contextual: 0,
            intentChanges: 0,
            drifts: 1,
            activities: 2,
            alignment: 50
        });

        insert.run({
            id: 3,
            intent: "Entertainment",
            device: "Laptop",
            goal: "Watch YouTube shorts",
            expectedDuration: 0,
            durationSeconds: 2104,
            aligned: 1,
            contextual: 0,
            intentChanges: 0,
            drifts: 0,
            activities: 1,
            alignment: 100
        });
    });

    seed();
}

function mapSession(row) {
    return {
        id: row.id,
        intent: row.intent,
        device: row.device,
        goal: row.goal,

        expectedDuration:
            row.expected_duration,

        durationSeconds:
            row.duration_seconds,

        aligned: row.aligned,
        contextual: row.contextual,

        intentChanges:
            row.intent_changes,

        drifts: row.drifts,
        activities: row.activities,
        alignment: row.alignment,

        createdAt:
            row.created_at
    };
}

function getAllSessions() {
    return db
        .prepare(`
            SELECT *
            FROM sessions
            ORDER BY id ASC
        `)
        .all()
        .map(mapSession);
}

function getSessionById(id) {
    const row = db
        .prepare(`
            SELECT *
            FROM sessions
            WHERE id = ?
        `)
        .get(id);

    return row
        ? mapSession(row)
        : null;
}

function createSession({
    intent,
    device,
    goal,
    expectedDuration
}) {
    const result = db
        .prepare(`
            INSERT INTO sessions (
                intent,
                device,
                goal,
                expected_duration
            )
            VALUES (?, ?, ?, ?)
        `)
        .run(
            intent,
            device,
            goal || "No specific goal",
            Number(expectedDuration) || 0
        );

    return getSessionById(
        Number(result.lastInsertRowid)
    );
}

function deleteSession(id) {
    const result = db
        .prepare(`
            DELETE FROM sessions
            WHERE id = ?
        `)
        .run(id);

    return result.changes > 0;
}

function getDatabaseInfo() {
    const result = db
        .prepare(`
            SELECT COUNT(*) AS sessionCount
            FROM sessions
        `)
        .get();

    return {
        engine: "SQLite",
        databaseFile: "whynow.db",
        sessionCount: result.sessionCount
    };
}

module.exports = {
    db,
    initializeDatabase,
    getAllSessions,
    getSessionById,
    createSession,
    deleteSession,
    getDatabaseInfo
};
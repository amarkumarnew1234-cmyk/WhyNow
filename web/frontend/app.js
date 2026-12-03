const apiStatus =
    document.getElementById("apiStatus");

const modal =
    document.getElementById("sessionModal");

const toast =
    document.getElementById("toast");

const pageTitle =
    document.getElementById("pageTitle");

const sectionNames = {
    dashboard: "Dashboard",
    sessions: "Sessions",
    insights: "Behaviour Insights",
    reports: "Historical Report"
};

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");

    setTimeout(() => {
        toast.classList.remove("visible");
    }, 2600);
}

function formatDuration(seconds) {
    if (seconds < 60) {
        return `${seconds}s`;
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes}m ${remainingSeconds}s`;
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        },
        ...options
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error || "Request failed"
        );
    }

    return data;
}

async function checkApi() {
    try {
        await apiRequest("/api/health");

        apiStatus.classList.add("online");

        apiStatus.innerHTML =
            '<span class="status-dot"></span>API Online';
    } catch (error) {
        apiStatus.classList.remove("online");

        apiStatus.innerHTML =
            '<span class="status-dot"></span>API Offline';
    }
}

function switchSection(name) {
    document
        .querySelectorAll(".page-section")
        .forEach((section) => {
            section.classList.remove(
                "active-section"
            );
        });

    document
        .querySelectorAll(".nav-item")
        .forEach((button) => {
            button.classList.remove("active");
        });

    const section =
        document.getElementById(
            `${name}Section`
        );

    if (section) {
        section.classList.add(
            "active-section"
        );
    }

    const nav =
        document.querySelector(
            `[data-section="${name}"]`
        );

    if (nav) {
        nav.classList.add("active");
    }

    pageTitle.textContent =
        sectionNames[name] || "WhyNow";
}

function renderRecentSessions(sessions) {
    const container =
        document.getElementById(
            "recentSessions"
        );

    if (!sessions.length) {
        container.innerHTML =
            '<div class="empty-state">No sessions recorded yet.</div>';

        return;
    }

    container.innerHTML = sessions
        .map(
            (session) => `
                <div class="recent-session">
                    <div class="session-icon">
                        ${session.intent.charAt(0)}
                    </div>

                    <div>
                        <h4>${session.intent}</h4>

                        <p>
                            ${session.goal}
                        </p>
                    </div>

                    <div class="alignment-chip">
                        ${session.alignment}%
                    </div>
                </div>
            `
        )
        .join("");
}

async function loadDashboard() {
    const data =
        await apiRequest("/api/dashboard");

    document.getElementById(
        "totalSessions"
    ).textContent = data.totalSessions;

    document.getElementById(
        "totalActivities"
    ).textContent = data.totalActivities;

    document.getElementById(
        "averageAlignment"
    ).textContent =
        `${data.averageAlignment}%`;

    document.getElementById(
        "heroAlignment"
    ).textContent =
        `${data.averageAlignment}%`;

    document.getElementById(
        "totalDrifts"
    ).textContent = data.drifts;

    renderRecentSessions(
        data.recentSessions
    );
}

async function loadInsights() {
    const data =
        await apiRequest("/api/insights");

    const {
        aligned,
        contextual,
        intentChanges,
        drifts
    } = data.percentages;

    document.getElementById(
        "alignedPercent"
    ).textContent = `${aligned}%`;

    document.getElementById(
        "contextualPercent"
    ).textContent = `${contextual}%`;

    document.getElementById(
        "intentPercent"
    ).textContent = `${intentChanges}%`;

    document.getElementById(
        "driftPercent"
    ).textContent = `${drifts}%`;

    document.getElementById(
        "alignedBar"
    ).style.width = `${aligned}%`;

    document.getElementById(
        "contextualBar"
    ).style.width = `${contextual}%`;

    document.getElementById(
        "intentBar"
    ).style.width = `${intentChanges}%`;

    document.getElementById(
        "driftBar"
    ).style.width = `${drifts}%`;

    document.getElementById(
        "insightAligned"
    ).textContent = `${aligned}%`;

    document.getElementById(
        "insightContextual"
    ).textContent = `${contextual}%`;

    document.getElementById(
        "insightIntent"
    ).textContent =
        `${intentChanges}%`;

    document.getElementById(
        "insightDrift"
    ).textContent = `${drifts}%`;
}

async function loadSessions() {
    const data =
        await apiRequest("/api/sessions");

    const container =
        document.getElementById(
            "sessionGrid"
        );

    if (!data.sessions.length) {
        container.innerHTML =
            '<div class="empty-state">No saved sessions.</div>';

        return;
    }

    container.innerHTML = data.sessions
        .slice()
        .reverse()
        .map(
            (session) => `
                <article class="session-card">

                    <div class="session-card-header">

                        <div>
                            <p class="eyebrow">
                                SESSION ${session.id}
                            </p>

                            <h4>
                                ${session.intent}
                            </h4>
                        </div>

                        <div class="alignment-chip">
                            ${session.alignment}%
                        </div>

                    </div>

                    <p>
                        ${session.goal}
                    </p>

                    <div class="session-meta">

                        <div class="meta-item">
                            <span>DEVICE</span>
                            <strong>
                                ${session.device}
                            </strong>
                        </div>

                        <div class="meta-item">
                            <span>ACTIVITIES</span>
                            <strong>
                                ${session.activities}
                            </strong>
                        </div>

                        <div class="meta-item">
                            <span>DURATION</span>
                            <strong>
                                ${formatDuration(
                                    session.durationSeconds
                                )}
                            </strong>
                        </div>

                        <div class="meta-item">
                            <span>DRIFTS</span>
                            <strong>
                                ${session.drifts}
                            </strong>
                        </div>

                    </div>

                    <button
                        class="delete-button"
                        onclick="deleteSession(${session.id})"
                    >
                        Delete session
                    </button>

                </article>
            `
        )
        .join("");
}

async function loadReports() {
    const data =
        await apiRequest("/api/reports");

    document.getElementById(
        "reportSessions"
    ).textContent = data.totalSessions;

    document.getElementById(
        "reportDuration"
    ).textContent =
        formatDuration(
            data.totalDurationSeconds
        );

    document.getElementById(
        "reportAverage"
    ).textContent =
        `${data.averageAlignment}%`;

    document.getElementById(
        "reportHighest"
    ).textContent =
        `${data.highestAlignment}%`;

    document.getElementById(
        "reportLowest"
    ).textContent =
        `${data.lowestAlignment}%`;
}

async function refreshApplication() {
    try {
        await Promise.all([
            checkApi(),
            loadDashboard(),
            loadInsights(),
            loadSessions(),
            loadReports()
        ]);
    } catch (error) {
        showToast(error.message);
    }
}

async function deleteSession(id) {
    const confirmed =
        window.confirm(
            `Delete Session ${id}?`
        );

    if (!confirmed) {
        return;
    }

    try {
        await apiRequest(
            `/api/sessions/${id}`,
            {
                method: "DELETE"
            }
        );

        showToast(
            `Session ${id} deleted`
        );

        await refreshApplication();
    } catch (error) {
        showToast(error.message);
    }
}

document
    .querySelectorAll(".nav-item")
    .forEach((button) => {
        button.addEventListener(
            "click",
            () => {
                switchSection(
                    button.dataset.section
                );
            }
        );
    });

document
    .querySelectorAll("[data-go]")
    .forEach((button) => {
        button.addEventListener(
            "click",
            () => {
                switchSection(
                    button.dataset.go
                );
            }
        );
    });

function openModal() {
    modal.classList.add("visible");
}

function closeModal() {
    modal.classList.remove("visible");
}

document
    .getElementById(
        "newSessionButton"
    )
    .addEventListener(
        "click",
        openModal
    );

document
    .getElementById(
        "newSessionButtonTwo"
    )
    .addEventListener(
        "click",
        openModal
    );

document
    .getElementById(
        "closeModal"
    )
    .addEventListener(
        "click",
        closeModal
    );

modal.addEventListener(
    "click",
    (event) => {
        if (event.target === modal) {
            closeModal();
        }
    }
);

document
    .getElementById(
        "sessionForm"
    )
    .addEventListener(
        "submit",
        async (event) => {
            event.preventDefault();

            const intent =
                document.getElementById(
                    "intentInput"
                ).value;

            const device =
                document.getElementById(
                    "deviceInput"
                ).value;

            const goal =
                document.getElementById(
                    "goalInput"
                ).value.trim();

            const expectedDuration =
                Number(
                    document.getElementById(
                        "durationInput"
                    ).value
                );

            try {
                const result =
                    await apiRequest(
                        "/api/sessions",
                        {
                            method: "POST",

                            body: JSON.stringify({
                                intent,
                                device,
                                goal,
                                expectedDuration
                            })
                        }
                    );

                showToast(
                    `Session ${result.session.id} started`
                );

                event.target.reset();

                document.getElementById(
                    "durationInput"
                ).value = 30;

                closeModal();

                await refreshApplication();

                switchSection(
                    "sessions"
                );
            } catch (error) {
                showToast(error.message);
            }
        }
    );

refreshApplication();
#include <stdio.h>

#include "export.h"

static const char *export_intent_to_string(
    IntentType intent
)
{
    switch (intent) {
        case INTENT_STUDY:
            return "Study";

        case INTENT_WORK:
            return "Work";

        case INTENT_COMMUNICATION:
            return "Communication";

        case INTENT_ENTERTAINMENT:
            return "Entertainment";

        case INTENT_PERSONAL:
            return "Personal Task";

        case INTENT_NO_PURPOSE:
            return "No Specific Purpose";

        default:
            return "Unknown";
    }
}

static const char *export_device_to_string(
    DeviceType device
)
{
    switch (device) {
        case DEVICE_PHONE:
            return "Phone";

        case DEVICE_LAPTOP:
            return "Laptop";

        case DEVICE_TABLET:
            return "Tablet";

        case DEVICE_OTHER:
            return "Other";

        default:
            return "Unknown";
    }
}

ExportStatus export_sessions_to_text(
    const Session *sessions,
    size_t session_count,
    const char *output_path
)
{
    FILE *file;
    size_t index;

    if (sessions == NULL ||
        session_count == 0 ||
        output_path == NULL ||
        output_path[0] == '\0') {
        return EXPORT_ERROR_INVALID_ARGUMENT;
    }

    file = fopen(
        output_path,
        "w"
    );

    if (file == NULL) {
        return EXPORT_ERROR_OPEN_FILE;
    }

    if (
        fprintf(
            file,
            "========================================\n"
            "           WHY NOW HISTORY EXPORT\n"
            "========================================\n\n"
            "Total Sessions: %lu\n\n",
            (unsigned long)session_count
        ) < 0
    ) {
        fclose(file);
        return EXPORT_ERROR_WRITE;
    }

    for (index = 0; index < session_count; index++) {
        const Session *session =
            &sessions[index];

        if (
            fprintf(
                file,
                "Session ID       : %d\n"
                "Intent           : %s\n"
                "Device           : %s\n"
                "Goal             : %s\n"
                "Activities       : %d\n"
                "Aligned          : %d\n"
                "Contextual       : %d\n"
                "Intent Changes   : %d\n"
                "Drifts           : %d\n"
                "Intent Alignment : %.2f%%\n"
                "Duration         : %ld seconds\n"
                "----------------------------------------\n\n",
                session->session_id,
                export_intent_to_string(
                    session->original_intent
                ),
                export_device_to_string(
                    session->device_type
                ),
                session->original_intent ==
                    INTENT_NO_PURPOSE
                    ? "N/A"
                    : session->goal,
                session->activity_count,
                session->aligned_count,
                session->contextual_count,
                session->intent_change_count,
                session->drift_count,
                session->alignment_percentage,
                session->actual_duration_seconds
            ) < 0
        ) {
            fclose(file);
            return EXPORT_ERROR_WRITE;
        }
    }

    if (fclose(file) != 0) {
        return EXPORT_ERROR_WRITE;
    }

    return EXPORT_SUCCESS;
}

const char *export_status_to_string(
    ExportStatus status
)
{
    switch (status) {
        case EXPORT_SUCCESS:
            return "Success";

        case EXPORT_ERROR_INVALID_ARGUMENT:
            return "Invalid argument";

        case EXPORT_ERROR_OPEN_FILE:
            return "Unable to open export file";

        case EXPORT_ERROR_WRITE:
            return "Export write error";

        default:
            return "Unknown export error";
    }
}

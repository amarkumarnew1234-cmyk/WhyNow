#ifndef EXPORT_H
#define EXPORT_H

#include <stddef.h>

#include "session.h"

typedef enum {
    EXPORT_SUCCESS = 0,
    EXPORT_ERROR_INVALID_ARGUMENT,
    EXPORT_ERROR_OPEN_FILE,
    EXPORT_ERROR_WRITE
} ExportStatus;

ExportStatus export_sessions_to_text(
    const Session *sessions,
    size_t session_count,
    const char *output_path
);

const char *export_status_to_string(
    ExportStatus status
);

#endif

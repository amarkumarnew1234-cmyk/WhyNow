#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "storage.h"

void initialize_storage_config(StorageConfig *config)
{
    if (config == NULL) {
        return;
    }

    config->file_path = DEFAULT_SESSION_DATA_FILE;
}

int storage_file_exists(const StorageConfig *config)
{
    FILE *file;

    if (config == NULL || config->file_path == NULL) {
        return 0;
    }

    file = fopen(config->file_path, "rb");

    if (file == NULL) {
        return 0;
    }

    fclose(file);

    return 1;
}

StorageStatus initialize_storage(
    const StorageConfig *config
)
{
    FILE *file;

    if (config == NULL || config->file_path == NULL) {
        return STORAGE_ERROR_INVALID_ARGUMENT;
    }

    if (storage_file_exists(config)) {
        return STORAGE_SUCCESS;
    }

    file = fopen(config->file_path, "wb");

    if (file == NULL) {
        return STORAGE_ERROR_OPEN_FILE;
    }

    if (fclose(file) != 0) {
        return STORAGE_ERROR_WRITE;
    }

    return STORAGE_SUCCESS;
}

StorageStatus save_session(
    const StorageConfig *config,
    const Session *session
)
{
    FILE *file;
    size_t written;

    if (config == NULL ||
        config->file_path == NULL ||
        session == NULL) {
        return STORAGE_ERROR_INVALID_ARGUMENT;
    }

    file = fopen(config->file_path, "ab");

    if (file == NULL) {
        return STORAGE_ERROR_OPEN_FILE;
    }

    written = fwrite(
        session,
        sizeof(Session),
        1,
        file
    );

    if (written != 1) {
        fclose(file);
        return STORAGE_ERROR_WRITE;
    }

    if (fclose(file) != 0) {
        return STORAGE_ERROR_WRITE;
    }

    return STORAGE_SUCCESS;
}

StorageStatus load_sessions(
    const StorageConfig *config,
    Session *sessions,
    size_t capacity,
    size_t *loaded_count
)
{
    FILE *file;
    size_t count;

    if (config == NULL ||
        config->file_path == NULL ||
        sessions == NULL ||
        loaded_count == NULL ||
        capacity == 0) {
        return STORAGE_ERROR_INVALID_ARGUMENT;
    }

    *loaded_count = 0;

    file = fopen(config->file_path, "rb");

    if (file == NULL) {
        return STORAGE_ERROR_OPEN_FILE;
    }

    count = fread(
        sessions,
        sizeof(Session),
        capacity,
        file
    );

    if (ferror(file)) {
        fclose(file);
        return STORAGE_ERROR_READ;
    }

    if (!feof(file)) {
        fclose(file);
        return STORAGE_ERROR_CAPACITY;
    }

    if (fclose(file) != 0) {
        return STORAGE_ERROR_READ;
    }

    *loaded_count = count;

    return STORAGE_SUCCESS;
}

StorageStatus delete_session(
    const StorageConfig *config,
    int session_id
)
{
    FILE *source_file;
    FILE *temporary_file;
    Session session;
    int found = 0;
    char *temporary_path;
    size_t temporary_path_length;

    if (config == NULL ||
        config->file_path == NULL ||
        session_id <= 0) {
        return STORAGE_ERROR_INVALID_ARGUMENT;
    }

    source_file = fopen(
        config->file_path,
        "rb"
    );

    if (source_file == NULL) {
        return STORAGE_ERROR_OPEN_FILE;
    }

    temporary_path_length =
        strlen(config->file_path) +
        strlen(".tmp") +
        1;

    temporary_path = malloc(
        temporary_path_length
    );

    if (temporary_path == NULL) {
        fclose(source_file);
        return STORAGE_ERROR_WRITE;
    }

    snprintf(
        temporary_path,
        temporary_path_length,
        "%s.tmp",
        config->file_path
    );

    temporary_file = fopen(
        temporary_path,
        "wb"
    );

    if (temporary_file == NULL) {
        free(temporary_path);
        fclose(source_file);
        return STORAGE_ERROR_OPEN_FILE;
    }

    while (
        fread(
            &session,
            sizeof(Session),
            1,
            source_file
        ) == 1
    ) {
        if (session.session_id == session_id) {
            found = 1;
            continue;
        }

        if (
            fwrite(
                &session,
                sizeof(Session),
                1,
                temporary_file
            ) != 1
        ) {
            fclose(temporary_file);
            fclose(source_file);
            remove(temporary_path);
            free(temporary_path);
            return STORAGE_ERROR_WRITE;
        }
    }

    if (ferror(source_file)) {
        fclose(temporary_file);
        fclose(source_file);
        remove(temporary_path);
        free(temporary_path);
        return STORAGE_ERROR_READ;
    }

    if (fclose(source_file) != 0) {
        fclose(temporary_file);
        remove(temporary_path);
        free(temporary_path);
        return STORAGE_ERROR_READ;
    }

    if (fclose(temporary_file) != 0) {
        remove(temporary_path);
        free(temporary_path);
        return STORAGE_ERROR_WRITE;
    }

    if (!found) {
        remove(temporary_path);
        free(temporary_path);
        return STORAGE_ERROR_NOT_FOUND;
    }

    if (remove(config->file_path) != 0) {
        remove(temporary_path);
        free(temporary_path);
        return STORAGE_ERROR_WRITE;
    }

    if (
        rename(
            temporary_path,
            config->file_path
        ) != 0
    ) {
        free(temporary_path);
        return STORAGE_ERROR_WRITE;
    }

    free(temporary_path);

    return STORAGE_SUCCESS;
}

StorageStatus clear_session_history(
    const StorageConfig *config
)
{
    FILE *file;

    if (config == NULL ||
        config->file_path == NULL) {
        return STORAGE_ERROR_INVALID_ARGUMENT;
    }

    file = fopen(
        config->file_path,
        "wb"
    );

    if (file == NULL) {
        return STORAGE_ERROR_OPEN_FILE;
    }

    if (fclose(file) != 0) {
        return STORAGE_ERROR_WRITE;
    }

    return STORAGE_SUCCESS;
}

StorageStatus backup_session_history(
    const StorageConfig *config,
    const char *backup_path
)
{
    FILE *source_file;
    FILE *backup_file;
    unsigned char buffer[4096];
    size_t bytes_read;

    if (config == NULL ||
        config->file_path == NULL ||
        backup_path == NULL ||
        backup_path[0] == '\0') {
        return STORAGE_ERROR_INVALID_ARGUMENT;
    }

    source_file = fopen(
        config->file_path,
        "rb"
    );

    if (source_file == NULL) {
        return STORAGE_ERROR_OPEN_FILE;
    }

    backup_file = fopen(
        backup_path,
        "wb"
    );

    if (backup_file == NULL) {
        fclose(source_file);
        return STORAGE_ERROR_OPEN_FILE;
    }

    while (
        (bytes_read = fread(
            buffer,
            1,
            sizeof(buffer),
            source_file
        )) > 0
    ) {
        if (
            fwrite(
                buffer,
                1,
                bytes_read,
                backup_file
            ) != bytes_read
        ) {
            fclose(backup_file);
            fclose(source_file);
            remove(backup_path);
            return STORAGE_ERROR_WRITE;
        }
    }

    if (ferror(source_file)) {
        fclose(backup_file);
        fclose(source_file);
        remove(backup_path);
        return STORAGE_ERROR_READ;
    }

    if (fclose(source_file) != 0) {
        fclose(backup_file);
        remove(backup_path);
        return STORAGE_ERROR_READ;
    }

    if (fclose(backup_file) != 0) {
        remove(backup_path);
        return STORAGE_ERROR_WRITE;
    }

    return STORAGE_SUCCESS;
}

StorageStatus restore_session_history(
    const StorageConfig *config,
    const char *backup_path
)
{
    FILE *backup_file;
    FILE *destination_file;
    unsigned char buffer[4096];
    size_t bytes_read;

    if (config == NULL ||
        config->file_path == NULL ||
        backup_path == NULL ||
        backup_path[0] == '\0') {
        return STORAGE_ERROR_INVALID_ARGUMENT;
    }

    backup_file = fopen(
        backup_path,
        "rb"
    );

    if (backup_file == NULL) {
        return STORAGE_ERROR_NOT_FOUND;
    }

    destination_file = fopen(
        config->file_path,
        "wb"
    );

    if (destination_file == NULL) {
        fclose(backup_file);
        return STORAGE_ERROR_OPEN_FILE;
    }

    while (
        (bytes_read = fread(
            buffer,
            1,
            sizeof(buffer),
            backup_file
        )) > 0
    ) {
        if (
            fwrite(
                buffer,
                1,
                bytes_read,
                destination_file
            ) != bytes_read
        ) {
            fclose(destination_file);
            fclose(backup_file);
            return STORAGE_ERROR_WRITE;
        }
    }

    if (ferror(backup_file)) {
        fclose(destination_file);
        fclose(backup_file);
        return STORAGE_ERROR_READ;
    }

    if (fclose(backup_file) != 0) {
        fclose(destination_file);
        return STORAGE_ERROR_READ;
    }

    if (fclose(destination_file) != 0) {
        return STORAGE_ERROR_WRITE;
    }

    return STORAGE_SUCCESS;
}

const char *storage_status_to_string(
    StorageStatus status
)
{
    switch (status) {
        case STORAGE_SUCCESS:
            return "Success";

        case STORAGE_ERROR_INVALID_ARGUMENT:
            return "Invalid argument";

        case STORAGE_ERROR_OPEN_FILE:
            return "Unable to open storage file";

        case STORAGE_ERROR_WRITE:
            return "Storage write error";

        case STORAGE_ERROR_READ:
            return "Storage read error";

        case STORAGE_ERROR_CAPACITY:
            return "Storage capacity reached";

        case STORAGE_ERROR_NOT_FOUND:
            return "Session not found";

        default:
            return "Unknown storage error";
    }
}

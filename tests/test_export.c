#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "export.h"
#include "session.h"

static int tests_run = 0;
static int tests_passed = 0;
static int tests_failed = 0;

static void check_test(
    int condition,
    const char *description
)
{
    tests_run++;

    if (condition) {
        tests_passed++;
        printf("[PASS] %s\n", description);
    } else {
        tests_failed++;
        printf("[FAIL] %s\n", description);
    }
}

int main(void)
{
    const char *export_file =
        "test_history_export.txt";

    Session sessions[2];

    FILE *file;
    char content[8192];
    size_t bytes_read;

    ExportStatus status;

    printf(
        "====================================\n"
        "        WhyNow Export Tests\n"
        "====================================\n\n"
    );

    remove(export_file);

    initialize_session(
        &sessions[0],
        101
    );

    sessions[0].original_intent =
        INTENT_STUDY;

    sessions[0].current_intent =
        INTENT_STUDY;

    sessions[0].device_type =
        DEVICE_LAPTOP;

    strncpy(
        sessions[0].goal,
        "Prepare DAA",
        sizeof(sessions[0].goal) - 1
    );

    sessions[0].goal[
        sizeof(sessions[0].goal) - 1
    ] = '\0';

    sessions[0].activity_count = 2;
    sessions[0].aligned_count = 1;
    sessions[0].drift_count = 1;
    sessions[0].alignment_percentage = 50.0;
    sessions[0].actual_duration_seconds = 120;

    initialize_session(
        &sessions[1],
        102
    );

    sessions[1].original_intent =
        INTENT_WORK;

    sessions[1].current_intent =
        INTENT_WORK;

    sessions[1].device_type =
        DEVICE_PHONE;

    strncpy(
        sessions[1].goal,
        "Review project",
        sizeof(sessions[1].goal) - 1
    );

    sessions[1].goal[
        sizeof(sessions[1].goal) - 1
    ] = '\0';

    sessions[1].activity_count = 1;
    sessions[1].aligned_count = 1;
    sessions[1].alignment_percentage = 100.0;
    sessions[1].actual_duration_seconds = 60;

    status = export_sessions_to_text(
        sessions,
        2,
        export_file
    );

    check_test(
        status == EXPORT_SUCCESS,
        "history export succeeds"
    );

    file = fopen(
        export_file,
        "r"
    );

    check_test(
        file != NULL,
        "export file is created"
    );

    content[0] = '\0';

    if (file != NULL) {
        bytes_read = fread(
            content,
            1,
            sizeof(content) - 1,
            file
        );

        content[bytes_read] = '\0';

        fclose(file);
    }

    check_test(
        strstr(
            content,
            "WHY NOW HISTORY EXPORT"
        ) != NULL,
        "export contains report heading"
    );

    check_test(
        strstr(
            content,
            "Total Sessions: 2"
        ) != NULL,
        "export contains session count"
    );

    check_test(
        strstr(
            content,
            "Session ID       : 101"
        ) != NULL,
        "export contains first session ID"
    );

    check_test(
        strstr(
            content,
            "Prepare DAA"
        ) != NULL,
        "export contains first session goal"
    );

    check_test(
        strstr(
            content,
            "50.00%"
        ) != NULL,
        "export contains alignment percentage"
    );

    check_test(
        strstr(
            content,
            "Session ID       : 102"
        ) != NULL,
        "export contains second session ID"
    );

    check_test(
        export_sessions_to_text(
            NULL,
            2,
            export_file
        ) == EXPORT_ERROR_INVALID_ARGUMENT,
        "export rejects null session array"
    );

    check_test(
        export_sessions_to_text(
            sessions,
            0,
            export_file
        ) == EXPORT_ERROR_INVALID_ARGUMENT,
        "export rejects zero session count"
    );

    check_test(
        export_sessions_to_text(
            sessions,
            2,
            ""
        ) == EXPORT_ERROR_INVALID_ARGUMENT,
        "export rejects empty output path"
    );

    check_test(
        strcmp(
            export_status_to_string(
                EXPORT_SUCCESS
            ),
            "Success"
        ) == 0,
        "export success status has readable text"
    );

    remove(export_file);

    printf(
        "\n====================================\n"
    );

    printf(
        "Tests run   : %d\n",
        tests_run
    );

    printf(
        "Tests passed: %d\n",
        tests_passed
    );

    printf(
        "Tests failed: %d\n",
        tests_failed
    );

    printf(
        "====================================\n"
    );

    if (tests_failed == 0) {
        printf(
            "RESULT: ALL EXPORT TESTS PASSED\n"
        );
        return 0;
    }

    printf(
        "RESULT: EXPORT TESTS FAILED\n"
    );

    return 1;
}

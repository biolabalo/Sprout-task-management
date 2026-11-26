-- Sprout Task Management Application
-- Sample Seed Data
--
-- Inserts realistic sample task records across all workflow statuses.
-- Idempotent: skips insertion if the tasks table already contains rows.

INSERT INTO tasks (title, description, status, created_at)
SELECT seed.title, seed.description, seed.status, seed.created_at
FROM (
  VALUES
    (
      'Finalise Q4 onboarding checklist',
      'Review engineering orientation documents, verify local setup instructions, and confirm repository access for incoming hires.',
      'Completed',
      NOW() - INTERVAL '3 days'
    ),
    (
      'Audit REST API input validation rules',
      'Verify title length bounds, whitespace trimming, and status enum enforcement across POST and PATCH endpoints.',
      'Completed',
      NOW() - INTERVAL '2 days'
    ),
    (
      'Configure PostgreSQL connection pooling',
      'Tune idle timeout, max client count, and graceful pool shutdown hooks on SIGINT and SIGTERM.',
      'In Progress',
      NOW() - INTERVAL '1 day'
    ),
    (
      'Implement status filter accessibility review',
      'Test keyboard navigation, focus indicators, and live-region announcements across screen readers and mobile viewports.',
      'In Progress',
      NOW() - INTERVAL '12 hours'
    ),
    (
      'Document database backup and restore runbook',
      'Add pg_dump commands, retention schedule, and staging restore verification steps to operations documentation.',
      'Pending',
      NOW() - INTERVAL '4 hours'
    ),
    (
      'Prepare sprint demo walkthrough',
      'Outline live walkthrough covering task creation, status updates, API validation responses, and CI test results.',
      'Pending',
      NOW() - INTERVAL '1 hour'
    )
) AS seed(title, description, status, created_at)
WHERE NOT EXISTS (SELECT 1 FROM tasks LIMIT 1);

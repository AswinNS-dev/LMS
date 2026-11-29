-- TETRAVATE LMS V1.0 - Optional Seed Data
-- Run after 001_initial_schema.sql

INSERT INTO organizations (id, name, slug, domain, is_active)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Tetravate Academy',
  'tetravate-academy',
  'academy.tetravate.local',
  TRUE
)
ON CONFLICT (slug) DO NOTHING;

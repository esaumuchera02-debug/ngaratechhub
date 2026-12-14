-- Data-subject rights request intake and restricted admin workflow.
create table if not exists public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null check (char_length(email) between 3 and 255),
  request_type text not null check (request_type in ('access','correction','deletion','restriction','objection','portability','consent_withdrawal','other')),
  details text not null check (char_length(details) between 10 and 2000),
  status text not null default 'received' check (status in ('received','identity_verification_required','in_progress','completed','declined')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists privacy_requests_user_created_idx
  on public.privacy_requests(user_id, created_at desc);
create index if not exists privacy_requests_status_created_idx
  on public.privacy_requests(status, created_at asc);
create unique index if not exists privacy_requests_one_open_per_user_idx
  on public.privacy_requests(user_id)
  where status in ('received','identity_verification_required','in_progress');
alter table public.privacy_requests enable row level security;
revoke all on public.privacy_requests from public, anon, authenticated;
grant all on public.privacy_requests to service_role;
comment on table public.privacy_requests is
  'Restricted data-subject rights requests. Access only through authenticated server functions after user/admin verification.';
notify pgrst, 'reload schema';

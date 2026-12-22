-- Keep contact details together with the structured calculator request.
alter table project_estimates
  add column if not exists full_name varchar(120) null,
  add column if not exists company varchar(160) null,
  add column if not exists project_type varchar(80) null,
  add column if not exists estimated_budget varchar(40) null,
  add column if not exists message text null;

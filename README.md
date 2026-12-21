# a simple to-do list web app with user accounts

### tech stack :
Nextjs /& supabase

## Hosting :
vercel & supabase

## Getting Started locally

First, create a new supabase project

second in your .env.local set this variables as follows:-
```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

next, on your supabase dashboard -> sql editor -> new have these:-

```bash
-- 1. Drop the old flat todos table
drop table if exists public.todos cascade;

-- 2. Create the lists table
create table public.lists (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null default auth.uid(),
  name text not null check (char_length(trim(name)) > 0),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Create the items table (cascades delete when a list is deleted)
create table public.items (
  id uuid default gen_random_uuid() primary key,
  list_id uuid references public.lists(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null default auth.uid(),
  text text not null check (char_length(trim(text)) > 0),
  is_done boolean not null default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Revoke anonymous access and grant permissions only to authenticated users
revoke all on table public.lists, public.items from anon;
grant select, insert, update, delete on table public.lists, public.items to authenticated;

-- 5. Enable Row Level Security (RLS) on both tables
alter table public.lists enable row level security;
alter table public.items enable row level security;

-- 6. Strict RLS policies for lists (users can only access their own lists)
create policy "Users can view their own lists"
on public.lists for select to authenticated
using (auth.uid() = user_id);

create policy "Users can create their own lists"
on public.lists for insert to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own lists"
on public.lists for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own lists"
on public.lists for delete to authenticated
using (auth.uid() = user_id);

-- 7. Strict RLS policies for items (verifies both user ownership AND parent list ownership)
create policy "Users can view their own items"
on public.items for select to authenticated
using (auth.uid() = user_id);

create policy "Users can insert items into their own lists"
on public.items for insert to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.lists
    where lists.id = list_id and lists.user_id = auth.uid()
  )
);

create policy "Users can update their own items"
on public.items for update to authenticated
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.lists
    where lists.id = list_id and lists.user_id = auth.uid()
  )
);

create policy "Users can delete their own items"
on public.items for delete to authenticated
using (auth.uid() = user_id);

```

Next, install the npm modules:-

```bash
npm install
yarn add / install
pnpm install
```

run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.




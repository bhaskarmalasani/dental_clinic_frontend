# Dental Lab WMS

Dental laboratory workflow management — Next.js 16, TypeScript, Material UI, Redux Toolkit (RTK Query).

## Quick start

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) → redirects to `/dashboard`.

API collection: `docs/api/Dental-Lab-WMS-API.postman_collection.json`

**Structure guide:** [docs/STRUCTURE.md](docs/STRUCTURE.md)

## Project structure

```
src/
├── app/                 # Routes only
├── components/
│   ├── layout/          # AppShell, Sidebar, PageHeader
│   └── ui/              # Card, SidePanel, LabLogo, UserAvatar
├── features/            # Business modules (cases, schedule, users…)
├── store/               # Redux + RTK Query
│   ├── api/             # baseApi + feature API slices
│   ├── hooks/           # useUsers (domain hooks)
│   ├── store.ts         # configureStore
│   ├── hooks.ts         # useAppDispatch / useAppSelector
│   ├── provider.tsx     # StoreProvider
│   └── index.ts         # Import from @/store
├── providers/           # React Context (settings, mock cases)
├── lib/                 # Pure functions (cases, schedule, utils)
├── config/              # Constants, theme, API config
├── hooks/               # Shared hooks (usePagination)
├── data/mock/           # Demo data until API wired
└── types/
```

## Import cheat sheet

```ts
import { UsersPage } from "@/features/users/UsersPage";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { useUsers, StoreProvider, ApiError } from "@/store";
import { useLabSettings } from "@/providers/lab-settings-provider";
import { formatDate } from "@/lib/utils";
import type { LabCase } from "@/types";
```

## Configuration

| Setting | Location |
|---------|----------|
| API URL | `.env.local` → `NEXT_PUBLIC_API_BASE_URL` |
| Lab scope | `.env.local` → `NEXT_PUBLIC_LAB_ID` |
| Lab profile & hours | Settings page (localStorage) |

**Production:** set `NEXT_PUBLIC_API_BASE_URL` to the HTTPS site origin (e.g. `https://erp.estheticdental.co.nz`), never `http://IP:4000`. Rebuild after changing it (`npm run build`). Do not overwrite the server `.env.local` when deploying code.

## Data sources

- **Users** — live API via RTK Query (`store/api/usersApi.ts`)
- **Cases, dentists, revenue** — mock data (`data/mock/`)

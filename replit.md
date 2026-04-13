# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

### ML Data Analysis & Decision Support (`artifacts/data-analysis`)

- **Frontend**: React (Vite) with Tailwind CSS, Recharts, react-dropzone
- **Backend**: Python Flask (`artifacts/flask-backend/app.py`) serving at `/flask-api/`
- **Port**: Frontend on 20144, Flask on 5001
- **AI**: Claude (claude-haiku-4-5) via Replit AI Integrations (Anthropic) for insights
- **Features**:
  - CSV drag-and-drop upload with auto-analysis (pandas)
  - Column type detection (numeric, categorical, datetime)
  - Summary stats (mean, median, std, quartiles, missing %)
  - Top correlations via pandas corr()
  - Outlier detection with IQR method (highlighted red in charts)
  - Auto-rendered charts: bar (categorical), line (time-series), scatter (numeric)
  - Column selector dropdown to switch chart views
  - AI decision insights panel: 3 insights + 2 recommendations in JSON format
  - Color-coded severity badges (critical/warning/info)
- **No auth, no database** — state stored in React only

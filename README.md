# LearnByCode — Interactive MySQL 8.4 Learning Platform

An interactive, extensible SQL learning workbench built on **real MySQL 8.4 (InnoDB)**. It helps new developers go beyond memorizing syntax by visualizing *how* and *why* SQL executes inside the database engine.

## What's Inside (Phase 1 MVP)

- **Real MySQL 8.4 Sandbox:** Every browser session gets its own isolated database (`lbc_sb_*`) cloned from the `ShopPulse` e-commerce template (`lbc_shoppulse_tpl`), running strict modern `sql_mode` (`ONLY_FULL_GROUP_BY`, `STRICT_TRANS_TABLES`, etc.).
- **Live Clause-by-Clause Visual Tracer:** Step through logical execution order (`FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT/WINDOW → DISTINCT → ORDER BY → LIMIT`) with real intermediate row counts, dropped-row samples, and automatic **JOIN Fan-Out warnings**.
- **Visual `EXPLAIN` Plan Analyzer:** Inspects real `EXPLAIN FORMAT=JSON` & `FORMAT=TREE` output to highlight Full Table Scans (`ALL`), `Covering Index` hits, `Using filesort`, and `Using temporary`.
- **Smart Error Coach:** Translates raw MySQL errors (`1054`, `1055`, `1062`, `1064`, `1111`, `1146`, `1213`, `1242`, `1451`, `1452`, `3024`) into clear explanations, actionable fixes, and links to docs/labs.
- **Mutation Diffs:** Running `INSERT`, `UPDATE`, or `DELETE` snapshots the target table before & after and highlights exact added/modified/removed rows.
- **"Under the Hood" Command Reference & Architecture Diagram:** Shows which MySQL Server & InnoDB layers each query touches, top pitfalls, and **PostgreSQL dialect notes** to prepare for future tracks.
- **24 Curated Labs (Build It + Break & Fix):**
  1. Execution Order & Foundations (`alias in WHERE`, `= NULL`, `''` vs `NULL` vs `'NULL'`, `AND`/`OR` multi-tenant leak)
  2. Filtering, Dates & Strings (`BETWEEN` datetime trap, implicit type coercion, `utf8mb4_0900_ai_ci` collation, `LIKE` wildcard escaping)
  3. Aggregation & `GROUP BY` Traps (`WHERE` vs `HAVING`, `ONLY_FULL_GROUP_BY`, `COUNT`/`AVG` NULL skew, conditional aggregation pivot)
  4. Joins & Relational Traps (`LEFT JOIN` + `WHERE` trap, **3x `JOIN` Fan-Out inflation**, `NOT IN` + `NULL` black hole, self-joins, `UNION` vs `UNION ALL`)
  5. Modern MySQL (`DENSE_RANK` vs `ROW_NUMBER`, `ROWS` vs `RANGE` running total bug, recursive CTE category tree, JSON `->` vs `->>` trap)
  6. Performance & `EXPLAIN` Lab (Full Table Scan, non-sargable `YEAR(created_at)`, ESR covering composite index)

## Extensible Multi-Track Architecture

The backend registers tracks through a clean `TrackManifest` + `QueryEngine` contract (`server/src/core/`):
- **Live now:** `mysql-8.4` (`ShopPulse`)
- **Ready to plug in later:** `postgres-17`, Redis, SQLite, or other interactive learning tracks without rewriting the core workbench UI.

## Quick Start

### Option A: One-Command Docker (MySQL 8.4 + Web App)
```bash
docker compose up -d --build
```
Then open **http://localhost:4000**. (MySQL is mapped to host port `3307` so it won't conflict with any local MySQL on `3306`.)

### Option B: Run Locally with Node
Make sure local MySQL 8.4 is running (default: `127.0.0.1:3306`, user `root`, empty password — override via `server/.env` with `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`).

### 2. Install, seed, build & run
```bash
npm run install:all
npm run seed
npm run build
npm run start
```
Then open **http://localhost:4000**!

For active development (API on `:4000` + Vite HMR on `:5173`):
```bash
npm run dev:server
npm run dev:web
```

> **Production sandboxing note:** For public multi-user hosting, run MySQL inside isolated containers with a dedicated least-privilege MySQL user per sandbox schema, strict CPU/memory quotas, and periodic cleanup of stale `lbc_sb_*` schemas.

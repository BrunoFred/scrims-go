# scrims-go
Scrims for Pokémon GO

A Next.js (App Router, TypeScript) app with PostgreSQL and Prisma. For local
development everything runs in Docker, so you only need Docker Desktop and git.

## Running locally

Docker Compose starts two containers:

- **app**: Node.js running `next dev`, with your code mounted so edits hot reload. You also run npm and Prisma commands in it.
- **db**: PostgreSQL, with its data kept in a Docker volume between restarts.

### 1. Clone the project (Windows: do it inside WSL2)

On Windows, clone the repository inside your WSL2 Linux filesystem (for example
`~/code/scrims-go` in an Ubuntu terminal), not on `C:\`. Docker Desktop reads
files from WSL2 much faster, and hot reload gets file change events right away.
Make sure Docker Desktop has WSL integration turned on for your distro
(Settings > Resources > WSL integration).

```bash
git clone https://github.com/BrunoFred/scrims-go.git
cd scrims-go
```

You can open the folder in VS Code from that terminal with `code .`.

### 2. Create your `.env`

```bash
cp .env.example .env
```

If you cloned inside WSL2, you can empty `WATCH_POLL_INTERVAL_MS` to turn off
polling and save CPU. If the project is on a Windows drive, keep it set, or hot
reload may not notice your changes.

### 3. Start it

```bash
docker compose up
```

The first start takes a few minutes while dependencies install. Then open
http://localhost:3000. http://localhost:3000/api/health checks that the app can
reach the database.

Stop with `Ctrl+C`, or `docker compose down` if it runs in the background
(`docker compose up -d`). Add `-v` to `down` to also delete the database data.

## Everyday commands

Run these while the containers are up:

| What | Command |
| --- | --- |
| Add a package | `docker compose exec app npm install <package>` |
| Create and apply a migration after editing `prisma/schema.prisma` | `docker compose exec app npx prisma migrate dev --name <change>` |
| Regenerate the Prisma client | `docker compose exec app npx prisma generate` |
| Open a shell in the app container | `docker compose exec app bash` |
| Open psql | `docker compose exec db psql -U scrims scrims` |
| Follow the app logs | `docker compose logs -f app` |

Install packages through the container, not on your machine, so they are
built for Linux. If dependencies get out of sync, reset them with
`docker compose down` and `docker volume rm scrims-go_node_modules`.

To browse the database with a GUI client (DBeaver, TablePlus and the like),
connect to `localhost:5432` with the user, password and database from `.env`.

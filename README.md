# Goliath by Mechanica Labs

![Goliath social preview](assets/goliath-social-preview-1280x640.png)

Goliath is an agent-first browser automation server built on the Camoufox Firefox runtime. It provides isolated user sessions, multi-tab workflows, accessibility snapshots with stable element references, an OpenClaw plugin, and a REST/OpenAPI surface.

## Quick start

Requires Node.js 22 or newer, plus `git`.

One command clones the repository, installs everything, and leaves a server running:

```bash
curl -fsSL https://raw.githubusercontent.com/ramon328/goliath/main/scripts/bootstrap.sh | bash
```

That clones into `~/goliath`, installs npm dependencies and the browser runtime, starts the server in the background on `http://localhost:9377`, and waits until it answers a health check before returning.

The bootstrap is idempotent and non-destructive. Pointed at an existing checkout it fast-forwards that checkout instead of cloning again, skips the update when there are local changes, and refuses to touch a directory it did not create.

```bash
# Options: flags or the matching environment variables
curl -fsSL .../bootstrap.sh | bash -s -- --dir ~/apps/goliath --port 9500
curl -fsSL .../bootstrap.sh | bash -s -- --foreground   # do not detach
curl -fsSL .../bootstrap.sh | bash -s -- --no-start     # install only
```

### Manual install

```bash
git clone https://github.com/ramon328/goliath.git
cd goliath
npm run setup
npm run up
```

`npm run setup` prepares a working install: it checks the environment, installs npm dependencies, downloads the browser runtime (~300 MB, once), and verifies the result. It is idempotent, so re-running it only fills in what is missing.

```bash
npm run setup                     # full setup
npm run doctor                    # report install status, change nothing
npm run install:browser           # runtime only, skip npm dependencies
node scripts/install.js --force   # reinstall the runtime
```

A plain `npm install` still downloads the runtime through the postinstall hook. Set `GOLIATH_SKIP_DOWNLOAD=1` to skip it and fetch the runtime later with `npm run install:browser`.

### Running the server

```bash
npm start        # foreground — use this in Docker or under a supervisor
npm run up       # background, waits until /health passes, then returns
npm run status   # is it up, on which port, since when
npm run logs     # last 60 log lines (-f to follow)
npm run down     # stop it
npm run restart
```

Background state lives in `.goliath/` inside the checkout — a PID file and the server log — so several checkouts on one machine each track their own process. A start that never becomes healthy is stopped again rather than left half-running, and the tail of the log is printed.

The server listens on `http://localhost:9377`. API documentation is available at `http://localhost:9377/docs`, and the machine-readable specification is at `/openapi.json`.

```bash
# Create a tab
curl -sS -X POST http://localhost:9377/tabs \
  -H 'Content-Type: application/json' \
  -d '{"userId":"agent1","sessionKey":"demo","url":"https://example.com"}'

# Use the returned tabId
curl -sS 'http://localhost:9377/tabs/TAB_ID/snapshot?userId=agent1'
```

The normal interaction loop is: create a tab, navigate, request a snapshot, act using element references such as `e1`, then request a fresh snapshot after navigation.

## Humanized input and telemetry

Click, type, and scroll requests accept `"humanized": true`. The API then uses curved pointer trajectories, bounded jitter and hesitation, variable key timing, or eased wheel pulses instead of a single instant automation event. An object form can select the `fast`, `balanced`, or `deliberate` profile.

```bash
curl -sS -X POST http://localhost:9377/tabs/TAB_ID/click \
  -H 'Content-Type: application/json' \
  -d '{"userId":"agent1","ref":"e1","humanized":{"profile":"balanced"}}'

curl -sS 'http://localhost:9377/tabs/TAB_ID/behavior?userId=agent1'
```

Behavior reports retain at most 512 in-memory events and summarize timing entropy and variance. Their `assessment` is a local diversity heuristic, not proof that a third-party CAPTCHA or bot detector will accept a session.

## Security

Set `GOLIATH_ACCESS_KEY` before exposing Goliath beyond a trusted loopback or private network. Send it as `Authorization: Bearer <key>`. Sensitive cookie and trace endpoints can additionally use `GOLIATH_API_KEY`; administrative shutdown can use `GOLIATH_ADMIN_KEY`.

Crash and hang reporting is disabled by default. To opt in to anonymized reports sent to the configured telemetry relay:

```bash
export GOLIATH_CRASH_REPORT_ENABLED=true
```

## Browser runtime

The product and API are named Goliath; the downloadable browser runtime is provided by the public `camoufox-js` package. `npm install` and `npm run setup` both download the compatible runtime. To skip that download in CI, set `GOLIATH_SKIP_DOWNLOAD=1`.

The runtime is staged to a temporary file before an existing install is replaced, so a failed or interrupted download leaves the previous working runtime in place. Run `npm run doctor` to check what is installed and where.

An existing compatible executable can be supplied with `GOLIATH_EXECUTABLE`. The legacy `CAMOUFOX_EXECUTABLE`, `CAMOUFOX_EXECUTABLE_PATH`, and `CAMOFOX_EXECUTABLE_PATH` aliases are also accepted.

Terminal output adapts to its environment: it is colorized and animated on an interactive terminal, and plain single-line text when piped or in CI. Set `NO_COLOR=1` to disable color, or `GOLIATH_ASCII=1` to replace box-drawing glyphs with ASCII.

## Plugins

Bundled plugins provide YouTube transcript extraction, persistent session storage, and optional VNC access. Enable or configure them in `goliath.config.json`.

```bash
npm run plugin list
npm run plugin install https://github.com/example/goliath-plugin
```

## Development

```bash
GOLIATH_SKIP_DOWNLOAD=1 npm install
npm run build
npm run generate-openapi
npm test
npm run benchmark:behavior
```

After changing any REST route, update its `@openapi` block and regenerate `openapi.json`.

The behavior benchmark runs 26 local synthetic gates across semantic, spatial, timing, grid, multi-step, unfamiliar-schema, typing, and scrolling cases. It uses deterministic gate solvers to measure the interaction layer, so its pass rate does not measure autonomous reasoning or real CAPTCHA acceptance. TLS/JA3 and IP reputation also require separate external validation.

## Docker

```bash
docker build -t goliath .
docker run --rm -p 9377:9377 \
  -e GOLIATH_ACCESS_KEY='replace-with-a-secret' \
  -e GOLIATH_CRASH_REPORT_ENABLED=false \
  goliath
```

Goliath is licensed under the MIT License. See [NOTICE.md](NOTICE.md) for attribution and project notices.

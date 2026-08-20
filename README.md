# Goliath by Mechanica Labs

![Goliath social preview](assets/goliath-social-preview-1280x640.png)

Goliath is an agent-first browser automation server built on the Camoufox Firefox runtime. It provides isolated user sessions, multi-tab workflows, accessibility snapshots with stable element references, an OpenClaw plugin, and a REST/OpenAPI surface.

## Quick start

Requires Node.js 22 or newer.

```bash
git clone https://github.com/Mechanica-Labs/goliath.git
cd goliath
npm install
npm start
```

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

The product and API are named Goliath; the downloadable browser runtime is provided by the public `camoufox-js` package. `npm install` downloads the compatible runtime. To skip that download in CI, set `GOLIATH_SKIP_DOWNLOAD=1`.

An existing compatible executable can be supplied with `GOLIATH_EXECUTABLE`. The legacy `CAMOUFOX_EXECUTABLE`, `CAMOUFOX_EXECUTABLE_PATH`, and `CAMOFOX_EXECUTABLE_PATH` aliases are also accepted.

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

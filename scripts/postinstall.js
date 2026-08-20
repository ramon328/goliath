#!/usr/bin/env node
// Postinstall: download the Goliath browser runtime and verify the cache.
//
// Why a script instead of an inline `npx camoufox-js fetch`:
//   1. Cross-platform: avoids POSIX-only `VAR= cmd` shell syntax (Windows
//      cmd.exe does not honor it).
//   2. Defends against PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 inherited from
//      the user's shell or a CI/Docker base image. `camoufox-js` honors
//      that flag by convention (same env name as `playwright`'s skip flag),
//      which leaves the binary cache empty and makes the server crash at
//      runtime with "Version information not found".
//   3. Verifies the cache after fetch and prints actionable remediation if the
//      binary is still missing.
//   4. Owns the progress rendering, so `npm install` shows one coherent report
//      instead of the dependency's own bar interleaved with npm's output.
//
// Exit behavior:
//   Always exits 0. Download failures produce warnings, not hard errors.
//   This ensures `npm install` succeeds in environments where the binary
//   download is blocked (CI, firewalls, plugin installs that only need the
//   JS tooling). The server prints a clear error at startup if the binary
//   is missing, and `npm run setup` retries with a non-zero exit code.

import { accessSync, constants, existsSync, statSync } from 'node:fs';
import { platform } from 'node:os';
import { pathToFileURL } from 'node:url';

import tui from '../lib/tui.js';
import {
  externalExecutableFromEnv,
  inspectInstall,
  installBrowser,
  shouldSkipDownload,
  versionFilePath,
} from '../lib/browser-install.js';

export { externalExecutableFromEnv };

function warn(message) {
  process.stderr.write(`[goliath] postinstall warning: ${message}\n`);
}

function abort(message) {
  warn(message);
  warn('The Goliath browser runtime may not have been downloaded.');
  warn('Run `npm run setup` before starting the server.');
  return false;
}

function assertExternalExecutable(path) {
  if (!existsSync(path)) return abort(`external Goliath executable does not exist: ${path}`);
  if (!statSync(path).isFile()) return abort(`external Goliath executable is not a file: ${path}`);
  if (platform() !== 'win32') {
    try {
      accessSync(path, constants.X_OK);
    } catch {
      return abort(`external Goliath executable is not executable: ${path}`);
    }
  }
  return true;
}

export async function main() {
  if (shouldSkipDownload()) {
    tui.line(`  ${tui.style.gray('goliath')} skipping runtime download (GOLIATH_SKIP_DOWNLOAD=1)`);
    return;
  }

  const external = externalExecutableFromEnv();
  if (external) {
    if (assertExternalExecutable(external.value)) {
      tui.line(`  ${tui.style.gray('goliath')} using runtime from ${external.name}; skipping download`);
    }
    return;
  }

  if (inspectInstall().installed) {
    tui.line(`  ${tui.style.gray('goliath')} browser runtime already installed`);
    return;
  }

  tui.line();
  tui.line(`  ${tui.gradientText('GOLIATH')} ${tui.style.gray('· installing browser runtime (one-time, ~300 MB)')}`);

  let bar = null;
  tui.hideCursor();
  try {
    await installBrowser({
      onEvent(event) {
        switch (event.type) {
          case 'resolve:done':
            tui.line(`  ${tui.style.gray('runtime')} ${event.version} ${tui.style.gray(event.release)}`);
            break;
          case 'download':
            if (event.phase === 'start') bar = tui.progress({ label: 'Downloading', total: event.total });
            else if (event.phase === 'data') bar?.update(event.transferred);
            else if (event.phase === 'retry') {
              bar?.done();
              bar = null;
              warn(`download attempt ${event.attempt} failed (${event.error}); retrying`);
            }
            break;
          case 'download:done':
            bar?.done('Downloaded');
            bar = null;
            break;
          case 'extract:start':
            bar = null;
            tui.info('Extracting…');
            break;
          case 'done':
            tui.ok(`Browser runtime ready ${tui.style.gray(event.version)}`);
            tui.line();
            break;
          default:
            break;
        }
      },
    });
  } catch (err) {
    bar?.done();
    warn(`runtime installation failed: ${err.message}`);
    warn(`  Expected file: ${versionFilePath()}`);
    warn('  Possible causes:');
    warn('    - Network failure during the download (check your connection)');
    warn('    - GitHub API rate limit — set GITHUB_TOKEN in your env and retry');
    warn('    - PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD re-exported by a wrapping process');
    warn('  Manual fix:  npm run setup');
  } finally {
    tui.showCursor();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {}).then(() => process.exit(0));
}

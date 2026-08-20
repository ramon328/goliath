#!/usr/bin/env node
// Goliath CLI entry point.
//
// With no arguments (or `start`) this boots the server in the foreground, which
// is the historical behavior of this binary and what Docker expects. Setup and
// background-lifecycle subcommands are routed to their scripts so a published
// install can manage a server without a repo checkout.

const [subcommand] = process.argv.slice(2);
const rest = process.argv.slice(3);

async function run(modulePath, argv) {
  const { main } = await import(modulePath);
  process.exit(await main(argv));
}

switch (subcommand) {
  case 'install':
  case 'setup':
    await run('../scripts/install.js', rest);
    break;
  case 'doctor':
    await run('../scripts/install.js', ['--check']);
    break;
  case 'up':
  case 'down':
  case 'restart':
  case 'status':
  case 'logs':
    await run('../scripts/service.js', [subcommand, ...rest]);
    break;
  default:
    await import('../server.js');
}

// Runs before `npm run dev`. Stops with a clear message if a port the app needs is in use.
import { connect } from 'node:net';

const inUse = port => new Promise(resolve => {
  const socket = connect({ port, host: '127.0.0.1' });
  socket.setTimeout(1000);
  socket.once('connect', () => { socket.destroy(); resolve(true); });
  for (const event of ['error', 'timeout']) socket.once(event, () => { socket.destroy(); resolve(false); });
});

const busy = [];
for (const port of [8000, 5173]) if (await inUse(port)) busy.push(port);
if (busy.length) {
  console.error(`\nAccountable can't start because port ${busy.join(' and port ')} is in use.\nIs it already running? Close the other program, then try again.\n`);
  process.exit(1);
}

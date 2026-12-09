import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Application } from '../src/index.js';

export interface Listening {
  base: string;
  close: () => Promise<void>;
}

/** starts the app on a random port */
export async function listen(app: Application): Promise<Listening> {
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;
  return {
    base: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

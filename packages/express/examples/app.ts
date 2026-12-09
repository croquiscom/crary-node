import http from 'node:http';
import path from 'node:path';
import { createApp } from '../src/index.js';
import routes from './routes/index.js';

const app = createApp({
  log4js_config: {
    appenders: {
      console: {
        layout: { type: 'json' },
        type: 'console',
      },
    },
    categories: {
      default: {
        appenders: ['console'],
        level: 'info',
      },
    },
  },
  project_name: 'examples',
  project_root: path.resolve(import.meta.dirname, '..'),
  routers: routes,
  session: {
    secret: 'secret',
    ttl: 360,
  },
});

const server = http.createServer(app);

server.listen(3000, () => {
  console.log('Server started');
});

import type { Router } from '../../../src/index.js';

import routes_hello from './hello.js';
import routes_logging from './logging.js';
import routes_promise from './promise.js';

export default (router: Router) => {
  routes_hello(router);
  routes_logging(router);
  routes_promise(router);
};

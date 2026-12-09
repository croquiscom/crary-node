import type { Router } from '../../src/index.js';

import routes_api from './api/index.js';

function routes_root(router: Router) {
  router.all('*splat', (req, res) => {
    res.sendError(404, new Error('missing api'));
  });
}

export default {
  '/api': routes_api,
  '': routes_root,
};

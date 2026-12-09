import type { BaseConfigType } from './default.js';
import MyEnvConfig from './my-env.js';

const Config: BaseConfigType = {
  nested: {
    env: 'my-env-alter',
    nested: {
      leaf: null,
    },
  },
};

export default [MyEnvConfig, Config];

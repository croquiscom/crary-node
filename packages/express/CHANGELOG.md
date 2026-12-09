# @croquiscom/crary-express

## 3.0.0

### Major Changes

- 0d6db06: Publish as ES modules only and require Node.js 22.15 or later.
  
  - The packages now have `"type": "module"` and an `exports` map. Only the package root can be imported.
  - CommonJS code can still load them with `require()`, which Node.js supports for ES modules.
- 0d6db06: Store sessions with `redis` (node-redis) and `connect-redis` 11 instead of `ioredis`, and update `cookie` to 2.
  
  - The session options (`redis.host`, `redis.port`, `redis.db`, `redis_connection_name`) are unchanged, and `redis.password` is now applied.
  - The Redis client reconnects by itself and logs connection errors.
  - The client is available as `app.session_redis_client`, for example to close it on shutdown.

## 2.5.1

### Patch Changes

- dc2c0f1: Build with TypeScript 7 (target ES2023, still CommonJS). The published API is unchanged.

## 2.5.0

### Minor Changes

- 6160cd5: add trust_proxy option to configure express 'trust proxy' setting

## 2.4.0

### Minor Changes

- 3a7b200: add login_user_account_id to access log

## 2.3.0

### Minor Changes

- 42c066c: update dependencies

## 2.2.0

### Minor Changes

- 6307fe1: fix undefined error by writeHeader().end()

## 2.1.0

### Minor Changes

- 3843b64: add more options to Redis Session Store

## 2.0.2

### Patch Changes

- 68ed7c1: remove unnecessary @types/cookie

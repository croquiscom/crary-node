---
'@croquiscom/crary-express': major
---

Store sessions with `redis` (node-redis) and `connect-redis` 11 instead of `ioredis`, and update `cookie` to 2.

- The session options (`redis.host`, `redis.port`, `redis.db`, `redis_connection_name`) are unchanged, and `redis.password` is now applied.
- The Redis client reconnects by itself and logs connection errors.
- The client is available as `app.session_redis_client`, for example to close it on shutdown.

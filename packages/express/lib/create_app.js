import os from 'node:os';
import { json, urlencoded } from 'body-parser';
import compression from 'compression';
import { RedisStore } from 'connect-redis';
import cookieParser from 'cookie-parser';
import express from 'express';
import expressSession from 'express-session';
import { hidePoweredBy } from 'helmet';
import { createClient } from 'redis';
import logger from './logger.js';
import * as response from './response.js';
function wrapPromise(args) {
    if (args.length > 0) {
        const handler = args[args.length - 1];
        args[args.length - 1] = async (req, res) => {
            try {
                const result = await handler(req, res);
                res.sendResult(result || {});
            }
            catch (error) {
                res.sendError(error);
            }
        };
    }
    return args;
}
const Router = express.Router;
Router.prototype.getPromise = function (...args) {
    return this.get.apply(this, wrapPromise(args));
};
Router.prototype.postPromise = function (...args) {
    return this.post.apply(this, wrapPromise(args));
};
Router.prototype.putPromise = function (...args) {
    return this.put.apply(this, wrapPromise(args));
};
Router.prototype.deletePromise = function (...args) {
    return this.delete.apply(this, wrapPromise(args));
};
function setupMiddlewares(app, config) {
    app.use((req, res, next) => {
        if (req.headers['content-type']) {
            req.headers['content-type'] = req.headers['content-type'].replace(/euc-kr/gi, 'utf-8');
        }
        next();
    });
    app.use(hidePoweredBy());
    app.use(compression());
    app.use(json({ limit: config.max_body_size || '10mb' }));
    app.use(urlencoded({ limit: config.max_body_size || '10mb', extended: true }));
    app.use(cookieParser());
}
function setupSession(app, config) {
    if (!config.session) {
        return;
    }
    const customExpressSession = config.session.custom_module ?? expressSession;
    const redis_client = createClient({
        socket: {
            host: config.session.redis?.host ?? '127.0.0.1',
            port: config.session.redis?.port ?? 6379,
        },
        database: config.session.redis?.db,
        password: config.session.redis?.password,
        name: config.session.redis_connection_name,
    });
    // node-redis reconnects by itself; without an error listener an error would crash the process
    redis_client.on('error', (error) => {
        console.error('Redis client for express session error:', error);
    });
    redis_client.connect().catch(() => {
        // reported through the error event
    });
    app.session_redis_client = redis_client;
    const session_store = new RedisStore({
        client: redis_client,
        ttl: config.session.custom_ttl ?? config.session.ttl,
        prefix: config.session.redis_store_prefix ? `${config.session.redis_store_prefix}:sess:` : undefined,
    });
    const session_middleware = customExpressSession({
        cookie: {
            domain: config.session.domain,
            maxAge: config.session.ttl * 1000,
            secure: config.session.secure,
            sameSite: config.session.same_site,
        },
        name: config.session.name,
        resave: false,
        rolling: config.session.rolling ?? true,
        saveUninitialized: config.session.save_uninitialized ?? false,
        secret: config.session.secret,
        store: session_store,
    });
    app.session_middleware = session_middleware;
    app.use(session_middleware);
}
function setupRouters(app, config) {
    for (const path in config.routers) {
        const ctor = config.routers[path];
        const router = express.Router();
        if (!path) {
            installCheck(router, config);
        }
        ctor(router, app);
        if (path) {
            app.use(path, router);
        }
        else {
            app.use(router);
        }
    }
}
function installCheck(router, config) {
    const worker_num = process.env.WORKER_NUM;
    router.get('/api/check', (req, res) => {
        req.skip_logging = true;
        const data = {
            dir: config.project_root,
            hostname: os.hostname(),
            memory: process.memoryUsage(),
            nodejs: process.version,
            session: true,
            uptime: process.uptime(),
            worker_num,
        };
        if (req.session == null) {
            data.session = false;
            res.status(400);
        }
        req.sessionID = undefined; // session이 생성되지 않도록 한다
        res.type('application/json; charset=utf-8');
        res.json(data);
    });
}
function setupErrorHandler(app) {
    const error_handler = (err, req, res, _next) => {
        if (!(err instanceof Error)) {
            err = new Error(err);
        }
        res.error = err;
        let code = err.status || res.statusCode;
        if (code < 400) {
            code = 500;
        }
        res.type('application/json; charset=utf-8').status(code).json({ error: err.message });
    };
    app.use(error_handler);
}
export default (config) => {
    const app = express();
    if (config.hooks?.after_create_app) {
        config.hooks.after_create_app(app);
    }
    app.set('trust proxy', config.trust_proxy ?? true);
    if (config.log4js_config) {
        app.use(logger(config));
    }
    setupMiddlewares(app, config);
    setupSession(app, config);
    setupRouters(app, config);
    setupErrorHandler(app);
    app.response._errors = config.errors || {};
    response.install(app.response);
    return app;
};

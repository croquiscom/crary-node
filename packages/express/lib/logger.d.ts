import type express from 'express';
import type { IExpressConfig } from './config.js';
export default _default;
declare function _default(config: IExpressConfig): express.RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;

Third-party integrations
========================

This guide shows how to integrate LogTape with popular web frameworks, ORMs,
and other third-party libraries for unified logging across different
JavaScript environments.


Drizzle ORM
-----------

*The @logtape/drizzle-orm package is available since LogTape 1.3.0.*

[Drizzle ORM] is a lightweight, TypeScript-first ORM that supports PostgreSQL,
MySQL, and SQLite.  LogTape provides a Drizzle ORM adapter through the
*@logtape/drizzle-orm* package, allowing you to use LogTape as Drizzle's
logging backend for database query logging:

::: code-group

~~~~ sh [Deno]
deno add jsr:@logtape/drizzle-orm
~~~~

~~~~ sh [npm]
npm add @logtape/drizzle-orm
~~~~

~~~~ sh [pnpm]
pnpm add @logtape/drizzle-orm
~~~~

~~~~ sh [Yarn]
yarn add @logtape/drizzle-orm
~~~~

~~~~ sh [Bun]
bun add @logtape/drizzle-orm
~~~~

~~~~ sh [vlt]
vlt install @logtape/drizzle-orm
~~~~

:::

Here's an example of using LogTape with Drizzle ORM:

~~~~ typescript twoslash
import { configure, getConsoleSink } from "@logtape/logtape";
import { getLogger } from "@logtape/drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

await configure({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: ["drizzle-orm"], sinks: ["console"], lowestLevel: "debug" }
  ],
});

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client, {
  logger: getLogger(),
});

// Now all database queries will be logged through LogTape
~~~~

[Drizzle ORM]: https://orm.drizzle.team/

### Custom category

You can specify a custom category for the logger:

~~~~ typescript twoslash
import { getLogger } from "@logtape/drizzle-orm";
// ---cut-before---
const logger = getLogger({
  category: ["myapp", "database"],
});
~~~~

### Custom log level

By default, queries are logged at the `debug` level.  You can change this:

~~~~ typescript twoslash
import { getLogger } from "@logtape/drizzle-orm";
// ---cut-before---
const logger = getLogger({
  level: "info",
});
~~~~

### Dialects

By default, the PostgreSQL dialect (`"pg"`) is used. You can change this:

~~~~ typescript twoslash
import { getLogger } from "@logtape/drizzle-orm";
// ---cut-before---
const logger = getLogger({
  dialect: "sqlite",  // "pg" | "sqlite"
});
~~~~

### Structured logging output

The adapter logs queries with structured data that includes:

 -  `formattedQuery`: The query with parameter placeholders (e.g., `$1`, `$2`)
    replaced with actual values for easier reading
 -  `query`: The original query string with placeholders
 -  `params`: The original parameters array

This allows you to:

 -  Get human-readable output with text formatters
 -  Get machine-parseable output with JSON Lines formatter
 -  Use full query and params data with OpenTelemetry, Sentry, and other sinks


Express
-------

*The @logtape/express package is available since LogTape 1.3.0.*

[Express] is the most popular Node.js web framework.  LogTape provides
an Express middleware adapter through the *@logtape/express* package,
which provides HTTP request logging using LogTape as the backend,
as an alternative to [Morgan]:

::: code-group

~~~~ sh [Deno]
deno add jsr:@logtape/express
~~~~

~~~~ sh [npm]
npm add @logtape/express
~~~~

~~~~ sh [pnpm]
pnpm add @logtape/express
~~~~

~~~~ sh [Yarn]
yarn add @logtape/express
~~~~

~~~~ sh [Bun]
bun add @logtape/express
~~~~

~~~~ sh [vlt]
vlt install @logtape/express
~~~~

:::

Here's an example of using LogTape with Express:

~~~~ typescript twoslash
import { configure, getConsoleSink } from "@logtape/logtape";
import { expressLogger } from "@logtape/express";
import express from "express";

await configure({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: ["express"], sinks: ["console"], lowestLevel: "info" }
  ],
});

const app = express();
app.use(expressLogger());

app.get("/", (req, res) => {
  res.json({ hello: "world" });
});

app.listen(3000);
~~~~

[Express]: https://expressjs.com/
[Morgan]: https://github.com/expressjs/morgan

### Custom category

You can specify a custom category for the logger:

~~~~ typescript twoslash
import { expressLogger } from "@logtape/express";
// ---cut-before---
const middleware = expressLogger({
  category: ["myapp", "http"],
});
~~~~

### Options

The middleware accepts the following options:

~~~~ typescript twoslash
import { expressLogger } from "@logtape/express";
// ---cut-before---
const middleware = expressLogger({
  category: ["myapp", "http"],  // Custom category (default: ["express"])
  level: "debug",                // Log level (default: "info")
  format: "dev",                 // Predefined format (default: "combined")
  skip: (req, res) => res.statusCode < 400,  // Skip successful requests
  immediate: false,              // Log after response (default: false)
  context: true,                 // Add requestId to request-scoped logs
});
~~~~

### Request context

Set `context: true` to add request-scoped correlation fields.  By default,
the middleware reads the `x-request-id` request header, generates an ID when
the header is missing, writes the resolved ID to the `x-request-id` response
header, and adds `requestId` to the request log record.

To make logs emitted by route handlers inherit the same `requestId`, configure
LogTape with `~Config.contextLocalStorage` as described in
[implicit contexts](./contexts.md#implicit-contexts):

~~~~ typescript twoslash
import { AsyncLocalStorage } from "node:async_hooks";
import { configure } from "@logtape/logtape";
import { expressLogger } from "@logtape/express";

await configure({
  sinks: {},
  loggers: [],
  contextLocalStorage: new AsyncLocalStorage(),
});

const middleware = expressLogger({ context: true });
~~~~

The context is established even when `skip` suppresses the request log, so
application logs inside the skipped request can still carry the same request
ID.

You can customize request ID headers and include additional request fields:

~~~~ typescript twoslash
import { expressLogger } from "@logtape/express";
// ---cut-before---
const middleware = expressLogger({
  context: {
    requestId: {
      headerNames: ["x-correlation-id", "x-request-id"],
      responseHeader: "x-request-id",
    },
    include: ["requestId", "method", "url", "httpVersion"],
    enrich: (req) => ({ route: req.path }),
  },
});
~~~~

### Completion log levels

By default, every request log record uses the `level` option.  To choose
the level from the response outcome instead, pass a `completionLevel`
callback.  It receives the request, the response, and a `RequestCompletion`
object with the final `status` and `responseTime`, and returns a log level:

~~~~ typescript twoslash
import { expressLogger } from "@logtape/express";
// ---cut-before---
const middleware = expressLogger({
  completionLevel: (req, res, { status, responseTime }) =>
    status >= 500 ? "error" : responseTime > 1000 ? "warning" : "info",
});
~~~~

The callback is called when the response finishes, after `skip`, and receives
the same values whichever `format` is used.  It is not used for
`immediate: true` logs, which are written before the outcome is known; those
always use `level`.

A route handler that throws or calls `next(error)` is logged with the status
of the response sent by Express's error handler, usually 500.  The error object
itself is not available to the middleware.  Express 4 does not forward
rejected promises from `async` handlers to its error handler, so such a request
may never finish and is not logged.  A connection closed before the response
finishes is not logged either.

If the callback throws or does not return a valid log level, for example
because it returns a promise, the failure is reported to the
[meta logger](./categories.md#meta-logger) and the record is written at
`level`.  The response is never affected.

### Predefined formats

The middleware supports structured presets and text presets:

 -  `"structured-combined"`: Structured request properties with all fields
    (default)
 -  `"structured-common"`: Structured request properties without
    `referrer`/`userAgent`
 -  `"combined"`: Deprecated alias for `"structured-combined"`
 -  `"common"`: Deprecated alias for `"structured-common"`
 -  `"morgan-combined"`: Morgan-compatible Apache combined access log output
 -  `"morgan-common"`: Morgan-compatible Apache common access log output
 -  `"dev"`: Concise output for development (e.g.,
    `GET /path 200 1.234 ms - 123`)
 -  `"short"`: Shorter format with remote address
 -  `"tiny"`: Minimal output

### Custom format function

You can also provide a custom format function that returns either a string
or an object with structured properties:

~~~~ typescript twoslash
import { expressLogger } from "@logtape/express";
// ---cut-before---
const middleware = expressLogger({
  format: (req, res, responseTime) => ({
    method: req.method,
    path: req.path,
    status: res.statusCode,
    duration: responseTime,
  }),
});
~~~~

### Structured logging output

When using the `"structured-combined"` format (default), the middleware logs
structured data that includes:

 -  `method`: HTTP request method
 -  `url`: Request URL
 -  `status`: HTTP response status code
 -  `responseTime`: Response time in milliseconds
 -  `contentLength`: Response content-length header value
 -  `remoteAddr`: Remote client address
 -  `userAgent`: User-Agent header value
 -  `referrer`: Referrer header value
 -  `httpVersion`: HTTP version (e.g., `"1.1"`)


Elysia
------

*The @logtape/elysia package is available since LogTape 2.0.0.*

[Elysia] is a fast, Bun-first web framework with end-to-end type safety.
LogTape provides an Elysia plugin adapter through the *@logtape/elysia* package,
which provides HTTP request logging using LogTape as the backend:

::: code-group

~~~~ sh [Deno]
deno add jsr:@logtape/elysia
~~~~

~~~~ sh [npm]
npm add @logtape/elysia
~~~~

~~~~ sh [pnpm]
pnpm add @logtape/elysia
~~~~

~~~~ sh [Yarn]
yarn add @logtape/elysia
~~~~

~~~~ sh [Bun]
bun add @logtape/elysia
~~~~

~~~~ sh [vlt]
vlt install @logtape/elysia
~~~~

:::

Since LogTape 2.4.0, this adapter supports Elysia 1.4 and Elysia 2 starting
with *2.0.0-beta.12*.  Elysia 2 is still in beta.  The `elysiaLogger()` options
are the same for both versions; application routes and hooks use the native
API of the installed Elysia version.

The application and adapter must resolve the same Elysia package copy and
module format.  Use ESM throughout or CommonJS throughout, including imported
child plugins.  Local request context relies on Elysia 2's internal hook and
route representation, which the compatibility tests check against the pinned
beta version.

When using `scope: "local"` with request context enabled, the adapter registers
an internal macro in Elysia 2.  Elysia 2 rejects adding macros to the parent app
from an async plugin function after `await`.  Register the logger before that
`await`, or return a separate logger plugin for Elysia to merge:

~~~~ typescript
const app = new Elysia().use(async () => {
  await initializeDatabase();
  return elysiaLogger({ scope: "local", context: true })
    .get("/", () => "Hello");
});
~~~~

Do not use `return app.use(elysiaLogger(...))` after `await` inside
`.use(async (app) => { ... })` with these options.  Returning the separate
plugin lets Elysia merge it in its ordered async plugin queue.  This restriction
does not affect `await` inside request handlers.

For Elysia 2 on Deno, add these overrides to your *deno.json* `imports` map,
alongside the LogTape imports.  The exact npm specifiers also redirect the
adapter's JSR dependencies, so the application and adapter share Elysia:

~~~~ json
{
  "imports": {
    "elysia": "npm:elysia@2.0.0-beta.12",
    "npm:elysia@^1.4.0": "npm:elysia@2.0.0-beta.12",
    "npm:elysia@^1.4.0/utils": "npm:elysia@2.0.0-beta.12/utils"
  }
}
~~~~

Keep all three mappings on the same Elysia version when upgrading.

Here's an example of using LogTape with Elysia:

~~~~ typescript twoslash
import { Elysia } from "elysia";
import { configure, getConsoleSink } from "@logtape/logtape";
import { elysiaLogger } from "@logtape/elysia";

await configure({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: ["elysia"], sinks: ["console"], lowestLevel: "info" }
  ],
});

const app = new Elysia()
  .use(elysiaLogger())
  .get("/", () => ({ hello: "world" }))
  .listen(3000);

console.log(`Server running at ${app.server?.url}`);
~~~~

[Elysia]: https://elysiajs.com/

### Custom category

You can specify a custom category for the logger:

~~~~ typescript twoslash
import { elysiaLogger } from "@logtape/elysia";
// ---cut-before---
const plugin = elysiaLogger({
  category: ["myapp", "http"],
});
~~~~

### Options

The plugin accepts the following options:

~~~~ typescript twoslash
import { elysiaLogger } from "@logtape/elysia";
// ---cut-before---
const plugin = elysiaLogger({
  category: ["myapp", "http"],  // Custom category (default: ["elysia"])
  level: "debug",                // Log level (default: "info")
  format: "dev",                 // Predefined format (default: "combined")
  skip: (ctx) => ctx.path === "/health",  // Skip health check endpoint
  logRequest: false,             // Log after response (default: false)
  scope: "global",               // Plugin scope (default: "global")
  context: true,                 // Add requestId to request-scoped logs
});
~~~~

### Request context

Set `context: true` to add request-scoped correlation fields.  By default,
the plugin reads the `x-request-id` request header, generates an ID when the
header is missing, writes the resolved ID to the `x-request-id` response
header, and adds `requestId` to request and error log records.

To make logs emitted by route handlers inherit the same `requestId`, configure
LogTape with `~Config.contextLocalStorage` as described in
[implicit contexts](./contexts.md#implicit-contexts):

~~~~ typescript twoslash
import { AsyncLocalStorage } from "node:async_hooks";
import { configure } from "@logtape/logtape";
import { elysiaLogger } from "@logtape/elysia";

await configure({
  sinks: {},
  loggers: [],
  contextLocalStorage: new AsyncLocalStorage(),
});

const plugin = elysiaLogger({ context: true });
~~~~

The context is established even when `skip` suppresses the request log, so
application logs inside the skipped request can still carry the same request
ID.

You can customize request ID headers and include additional request fields:

~~~~ typescript twoslash
import { elysiaLogger } from "@logtape/elysia";
// ---cut-before---
const plugin = elysiaLogger({
  context: {
    requestId: {
      headerNames: ["x-correlation-id", "x-request-id"],
      responseHeader: "x-request-id",
    },
    include: ["requestId", "method", "path", "userAgent"],
    enrich: (ctx) => ({ route: ctx.path }),
  },
});
~~~~

### Plugin scope

Elysia supports plugin scoping to control how lifecycle hooks propagate:

 -  `"global"`: Hooks apply to all routes in the application (default)
 -  `"scoped"`: Hooks apply to the parent instance where the plugin is used
    (Elysia 2 calls this scope `"plugin"`)
 -  `"local"`: Hooks only apply within the plugin itself

~~~~ typescript twoslash
import { elysiaLogger } from "@logtape/elysia";
// ---cut-before---
// Only log requests within a specific group
const plugin = elysiaLogger({
  scope: "scoped",
});
~~~~

### Completion log levels

By default, request log records use the `level` option and error records use
`"error"`.  To choose the level from the response outcome instead, pass
a `completionLevel` callback.  It receives the Elysia context and
a `RequestCompletion` object with the `status`, the `responseTime`, and, for
error records, the `error`, and returns a log level:

~~~~ typescript twoslash
import { elysiaLogger } from "@logtape/elysia";
// ---cut-before---
const plugin = elysiaLogger({
  completionLevel: (ctx, { status, responseTime }) =>
    status >= 500 ? "error" : responseTime > 1000 ? "warning" : "info",
});
~~~~

The callback is called after `skip` for the record written after a handler
completes and for the record written by the error hook, so it can also log,
for example, 404 errors at `"info"`.  It receives the same values whichever
`format` is used.  It is not used for `logRequest: true` logs, which are
written before the outcome is known; those always use `level`.

Choosing a level never adds or removes a record.  When a later hook or
response validation fails after the plugin has logged the handler's result,
Elysia runs the error hook as well, so the request has both records and the
callback is called for each.

`status` is a number.  A returned `Response` or `status()` value and string
status names are resolved, so on Elysia 1 it can differ from the record's
`status` property, which shows `set.status` as before.  For a returned
`Response`, `status` follows current Elysia versions: a non-200 `set.status`
replaces a 200 response status, and a non-200 response status is kept.
Elysia 1.4.0 instead sends a non-200 `set.status` over most non-200 response
statuses, so `status` can differ from the sent status there.  Hooks that run
after the plugin's hooks, such as an error handler registered later, can still
change the status sent to the client.  Failures while streaming a response
body are not observed.

If the callback throws or does not return a valid log level, for example
because it returns a promise, the failure is reported to the
[meta logger](./categories.md#meta-logger) and the record is written at
`level`, or at `"error"` for an error record.  The response is never affected.

### Predefined formats

The plugin supports structured presets and text presets:

 -  `"structured-combined"`: Structured request properties (default)
 -  `"structured-common"`: Structured request properties without
    `referrer`/`userAgent`
 -  `"combined"`: Deprecated alias for `"structured-combined"`
 -  `"common"`: Deprecated alias for `"structured-common"`
 -  `"morgan-combined"`: Morgan-compatible Apache combined access log output
 -  `"morgan-common"`: Morgan-compatible Apache common access log output
 -  `"dev"`: Concise output for development (e.g.,
    `GET /path 200 1.234 ms - 123`)
 -  `"short"`: Shorter format with URL
 -  `"tiny"`: Minimal output

Elysia does not expose socket-level fields consistently across runtimes.  The
Morgan-compatible text formats use `X-Forwarded-For` for the remote address and
render unavailable fields, such as the HTTP version, as `-`.

### Custom format function

You can also provide a custom format function that returns either a string
or an object with structured properties:

~~~~ typescript twoslash
import { elysiaLogger } from "@logtape/elysia";
// ---cut-before---
const plugin = elysiaLogger({
  format: (ctx, responseTime) => ({
    method: ctx.request.method,
    path: ctx.path,
    status: ctx.set.status,
    duration: responseTime,
  }),
});
~~~~

### Error logging

The plugin automatically logs errors at the error level using Elysia's
`onError` hook in Elysia 1 or `error` hook in Elysia 2.  Error logs include
`errorMessage` in addition to standard request properties.  `errorCode` is
Elysia 1's context code, or Elysia 2's `error.code` when it is a string or
number; it is omitted when Elysia 2 supplies no code.  Use `completionLevel`
to choose a different level for error records; see
[completion log levels](#completion-log-levels-1).

### Structured logging output

When using the `"structured-combined"` format (default), the plugin logs
structured data that includes:

 -  `method`: HTTP request method
 -  `url`: Request URL
 -  `path`: Request path
 -  `status`: HTTP response status code
 -  `responseTime`: Response time in milliseconds
 -  `contentLength`: Response content-length header value
 -  `remoteAddr`: Remote client address (from X-Forwarded-For header)
 -  `userAgent`: User-Agent header value
 -  `referrer`: Referrer header value


Hono
----

*The @logtape/hono package is available since LogTape 1.3.0.*

[Hono] is a modern web framework that works across multiple JavaScript runtimes.
LogTape provides a Hono adapter through the *@logtape/hono* package, allowing
you to use LogTape as Hono's logging backend with HTTP request logging:

::: code-group

~~~~ sh [Deno]
deno add jsr:@logtape/hono
~~~~

~~~~ sh [npm]
npm add @logtape/hono
~~~~

~~~~ sh [pnpm]
pnpm add @logtape/hono
~~~~

~~~~ sh [Yarn]
yarn add @logtape/hono
~~~~

~~~~ sh [Bun]
bun add @logtape/hono
~~~~

~~~~ sh [vlt]
vlt install @logtape/hono
~~~~

:::

Here's an example of using LogTape with Hono:

~~~~ typescript twoslash
import { Hono } from "hono";
import { configure, getConsoleSink } from "@logtape/logtape";
import { honoLogger } from "@logtape/hono";

await configure({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: ["hono"], sinks: ["console"], lowestLevel: "info" }
  ],
});

const app = new Hono();
app.use(honoLogger());

app.get("/", (c) => c.json({ hello: "world" }));

// Works in Deno, Node.js, Bun, Cloudflare Workers, etc.
export default app;
~~~~

[Hono]: https://hono.dev/

### Custom category

You can specify a custom category for the logger:

~~~~ typescript twoslash
import { honoLogger } from "@logtape/hono";
// ---cut-before---
const middleware = honoLogger({
  category: ["myapp", "http"],
});
~~~~

### Options

The middleware accepts the following options:

~~~~ typescript twoslash
import { honoLogger } from "@logtape/hono";
// ---cut-before---
const middleware = honoLogger({
  category: ["myapp", "http"],  // Custom category (default: ["hono"])
  level: "debug",                // Log level (default: "info")
  format: "dev",                 // Predefined format (default: "combined")
  skip: (c) => c.req.path === "/health",  // Skip health check endpoint
  logRequest: false,             // Log after response (default: false)
  context: true,                 // Add requestId to request-scoped logs
});
~~~~

### Request context

Set `context: true` to add request-scoped correlation fields.  By default,
the middleware reads the `x-request-id` request header, generates an ID when
the header is missing, writes the resolved ID to the `x-request-id` response
header, and adds `requestId` to the request log record.

To make logs emitted by route handlers inherit the same `requestId`, configure
LogTape with `~Config.contextLocalStorage` as described in
[implicit contexts](./contexts.md#implicit-contexts):

~~~~ typescript twoslash
import { AsyncLocalStorage } from "node:async_hooks";
import { configure } from "@logtape/logtape";
import { honoLogger } from "@logtape/hono";

await configure({
  sinks: {},
  loggers: [],
  contextLocalStorage: new AsyncLocalStorage(),
});

const middleware = honoLogger({ context: true });
~~~~

The context is established even when `skip` suppresses the request log, so
application logs inside the skipped request can still carry the same request
ID.

You can customize request ID headers and include additional request fields:

~~~~ typescript twoslash
import { honoLogger } from "@logtape/hono";
// ---cut-before---
const middleware = honoLogger({
  context: {
    requestId: {
      headerNames: ["x-correlation-id", "x-request-id"],
      responseHeader: "x-request-id",
    },
    include: ["requestId", "method", "path", "userAgent"],
    enrich: (c) => ({ route: c.req.path }),
  },
});
~~~~

### Streamed responses

With the default `logRequest: false`, the access log is written when the
response body stream completes, errors, or is cancelled, so `responseTime`
covers the whole stream.  Register `honoLogger()` before any middleware that
may replace `c.res` after the chain returns, and make sure the response body
is consumed as a real HTTP server does; a `Response` whose body is dropped
without being read or cancelled is never logged.  Responses with a null or
already-locked body, and `HEAD` responses, are logged immediately.  Because
the body is wrapped, responses are sent as streams rather than with
runtime-generated `Content-Length` framing.

### Completion log levels

By default, every request log record uses the `level` option.  To choose
the level from the response outcome instead, pass a `completionLevel`
callback.  It receives the Hono context and a `RequestCompletion` object, and
returns a log level:

~~~~ typescript twoslash
import { honoLogger } from "@logtape/hono";
// ---cut-before---
const middleware = honoLogger({
  completionLevel: (c, { status, responseTime, error, aborted }) =>
    status >= 500 || error != null
      ? "error"
      : aborted || responseTime > 1000
      ? "warning"
      : "info",
});
~~~~

`RequestCompletion` has the following properties:

 -  `status`: HTTP response status code
 -  `responseTime`: Response time in milliseconds, covering the whole body
    stream
 -  `error`: The error that terminated the response body stream, or otherwise
    the error that Hono's error handler turned into the response (`c.error`)
 -  `aborted`: Whether the response body was cancelled before it completed,
    for example because the client disconnected

The callback is called when the request log record is written, after `skip`,
and receives the same values whichever `format` is used.  It is not used for
`logRequest: true` logs, which are written before the outcome is known; those
always use `level`.

Only failures to read the response body are reported as stream errors.  Hono's
`stream()` and `streamText()` helpers catch errors thrown by their callbacks
and close the stream normally, so those errors are not reported.  Whether
a client disconnect cancels the body depends on the runtime.  When the body
both fails and is cancelled, the first one observed is reported.

If the callback throws or does not return a valid log level, for example
because it returns a promise, the failure is reported to the
[meta logger](./categories.md#meta-logger) and the record is written at
`level`.  The response is never affected.

### Predefined formats

The middleware supports structured presets and text presets:

 -  `"structured-combined"`: Structured request properties (default)
 -  `"structured-common"`: Structured request properties without
    `referrer`/`userAgent`
 -  `"combined"`: Deprecated alias for `"structured-combined"`
 -  `"common"`: Deprecated alias for `"structured-common"`
 -  `"morgan-combined"`: Morgan-compatible Apache combined access log output
 -  `"morgan-common"`: Morgan-compatible Apache common access log output
 -  `"dev"`: Concise output for development (e.g.,
    `GET /path 200 1.234 ms - 123`)
 -  `"short"`: Shorter format with URL
 -  `"tiny"`: Minimal output

Hono does not expose socket-level fields consistently across runtimes.  The
Morgan-compatible text formats use `X-Forwarded-For` for the remote address and
render unavailable fields, such as the HTTP version, as `-`.

### Custom format function

You can also provide a custom format function that returns either a string
or an object with structured properties:

~~~~ typescript twoslash
import { honoLogger } from "@logtape/hono";
// ---cut-before---
const middleware = honoLogger({
  format: (c, responseTime) => ({
    method: c.req.method,
    path: c.req.path,
    status: c.res.status,
    duration: responseTime,
  }),
});
~~~~

### Structured logging output

When using the `"structured-combined"` format (default), the middleware logs
structured data that includes:

 -  `method`: HTTP request method
 -  `url`: Request URL
 -  `path`: Request path
 -  `status`: HTTP response status code
 -  `responseTime`: Response time in milliseconds
 -  `contentLength`: Response content-length header value
 -  `userAgent`: User-Agent header value
 -  `referrer`: Referrer header value


Fastify
-------

*The @logtape/fastify package is available since LogTape 1.3.0.*

[Fastify] is a fast and low-overhead web framework for Node.js.
LogTape provides a [Pino]-compatible logger adapter through the
*@logtape/fastify* package, allowing you to use LogTape as Fastify's
logging backend with seamless integration:

::: code-group

~~~~ sh [Deno]
deno add jsr:@logtape/fastify
~~~~

~~~~ sh [npm]
npm add @logtape/fastify
~~~~

~~~~ sh [pnpm]
pnpm add @logtape/fastify
~~~~

~~~~ sh [Yarn]
yarn add @logtape/fastify
~~~~

~~~~ sh [Bun]
bun add @logtape/fastify
~~~~

~~~~ sh [vlt]
vlt install @logtape/fastify
~~~~

:::

Here's an example of using LogTape with Fastify:

~~~~ typescript twoslash
import { configure, getConsoleSink } from "@logtape/logtape";
import { getLogTapeFastifyLogger } from "@logtape/fastify";
import Fastify from "fastify";

await configure({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: ["fastify"], sinks: ["console"], lowestLevel: "info" }
  ],
});

const fastify = Fastify({
  loggerInstance: getLogTapeFastifyLogger(),
});

fastify.get("/", async (request, reply) => {
  // Uses LogTape under the hood with request context
  request.log.info("Handling request");
  return { hello: "world" };
});

await fastify.listen({ port: 3000 });
~~~~

[Fastify]: https://fastify.dev/
[Pino]: https://getpino.io/

### Custom category

You can specify a custom category for the logger:

~~~~ typescript twoslash
import { getLogTapeFastifyLogger } from "@logtape/fastify";
// ---cut-before---
const logger = getLogTapeFastifyLogger({
  category: ["myapp", "http"],
});
~~~~

### Child loggers

Fastify automatically creates child loggers with request-scoped bindings
(like `reqId`). These bindings are passed to LogTape's structured logging:

~~~~ typescript twoslash
import Fastify from "fastify";
import { getLogTapeFastifyLogger } from "@logtape/fastify";
// ---cut-before---
const fastify = Fastify({
  loggerInstance: getLogTapeFastifyLogger(),
});

fastify.get("/users/:id", async (request, reply) => {
  // Child logger automatically includes reqId and any additional bindings
  request.log.info({ userId: request.params }, "Fetching user");
  return { user: "data" };
});
~~~~

### Pino method signatures

The adapter supports all Pino-style logging signatures:

~~~~ typescript twoslash
import { getLogTapeFastifyLogger } from "@logtape/fastify";
const logger = getLogTapeFastifyLogger();
// ---cut-before---
// Simple message
logger.info("Hello world");

// Printf-style interpolation
logger.info("User %s logged in %d times", "alice", 3);

// Object with message
logger.info({ userId: 123, action: "login" }, "User logged in");

// Object with msg property
logger.info({ msg: "User logged in", userId: 123 });

// Object only
logger.info({ data: { key: "value" } });
~~~~


GraphQL Yoga
------------

*The @logtape/graphql-yoga package is available since LogTape 2.3.0.*

[GraphQL Yoga] is a GraphQL server that works across JavaScript runtimes.
LogTape provides a Yoga logger adapter through the *@logtape/graphql-yoga*
package, allowing you to use LogTape as Yoga's logging backend:

::: code-group

~~~~ sh [Deno]
deno add jsr:@logtape/graphql-yoga
~~~~

~~~~ sh [npm]
npm add @logtape/graphql-yoga
~~~~

~~~~ sh [pnpm]
pnpm add @logtape/graphql-yoga
~~~~

~~~~ sh [Yarn]
yarn add @logtape/graphql-yoga
~~~~

~~~~ sh [Bun]
bun add @logtape/graphql-yoga
~~~~

~~~~ sh [vlt]
vlt install @logtape/graphql-yoga
~~~~

:::

Here's an example of using LogTape with GraphQL Yoga:

~~~~ typescript twoslash
import { configure, getConsoleSink } from "@logtape/logtape";
import { getYogaLogger } from "@logtape/graphql-yoga";
import { createSchema, createYoga } from "graphql-yoga";

await configure({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: ["graphql-yoga"], sinks: ["console"], lowestLevel: "debug" }
  ],
});

const yoga = createYoga({
  schema: createSchema({
    typeDefs: /* GraphQL */ `
      type Query {
        hello: String!
      }
    `,
    resolvers: {
      Query: {
        hello: () => "world",
      },
    },
  }),
  logging: getYogaLogger(),
});
~~~~

[GraphQL Yoga]: https://the-guild.dev/graphql/yoga-server

### Custom category

You can specify a custom category for the logger:

~~~~ typescript twoslash
import { getYogaLogger } from "@logtape/graphql-yoga";
// ---cut-before---
const logger = getYogaLogger({
  category: ["myapp", "graphql"],
});
~~~~

### Custom log levels

Yoga exposes `debug`, `info`, `warn`, and `error` logger methods.  By default,
these map to LogTape's `debug`, `info`, `warning`, and `error` levels.  You can
customize the mapping:

~~~~ typescript twoslash
import { getYogaLogger } from "@logtape/graphql-yoga";
// ---cut-before---
const logger = getYogaLogger({
  levelsMap: {
    debug: "trace",
    warn: "error",
  },
});
~~~~


Koa
---

*The @logtape/koa package is available since LogTape 1.3.0.*

[Koa] is a modern, lightweight web framework for Node.js that uses async/await
throughout.  LogTape provides a Koa middleware adapter through the
*@logtape/koa* package, which provides HTTP request logging using LogTape as
the backend, as an alternative to [koa-logger]:

::: code-group

~~~~ sh [Deno]
deno add jsr:@logtape/koa
~~~~

~~~~ sh [npm]
npm add @logtape/koa
~~~~

~~~~ sh [pnpm]
pnpm add @logtape/koa
~~~~

~~~~ sh [Yarn]
yarn add @logtape/koa
~~~~

~~~~ sh [Bun]
bun add @logtape/koa
~~~~

~~~~ sh [vlt]
vlt install @logtape/koa
~~~~

:::

Here's an example of using LogTape with Koa:

~~~~ typescript twoslash
import { configure, getConsoleSink } from "@logtape/logtape";
import { koaLogger } from "@logtape/koa";
import Koa from "koa";

await configure({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: ["koa"], sinks: ["console"], lowestLevel: "info" }
  ],
});

const app = new Koa();
app.use(koaLogger());

app.use((ctx) => {
  ctx.body = { hello: "world" };
});

app.listen(3000);
~~~~

[Koa]: https://koajs.com/
[koa-logger]: https://github.com/koajs/logger

### Custom category

You can specify a custom category for the logger:

~~~~ typescript twoslash
import { koaLogger } from "@logtape/koa";
// ---cut-before---
const middleware = koaLogger({
  category: ["myapp", "http"],
});
~~~~

### Options

The middleware accepts the following options:

~~~~ typescript twoslash
import { koaLogger } from "@logtape/koa";
// ---cut-before---
const middleware = koaLogger({
  category: ["myapp", "http"],  // Custom category (default: ["koa"])
  level: "debug",                // Log level (default: "info")
  format: "dev",                 // Predefined format (default: "combined")
  skip: (ctx) => ctx.path === "/health",  // Skip health check endpoint
  logRequest: false,             // Log after response (default: false)
  context: true,                 // Add requestId to request-scoped logs
});
~~~~

### Request context

Set `context: true` to add request-scoped correlation fields.  By default,
the middleware reads the `x-request-id` request header, generates an ID when
the header is missing, writes the resolved ID to the `x-request-id` response
header, and adds `requestId` to the request log record.

To make logs emitted by route handlers inherit the same `requestId`, configure
LogTape with `~Config.contextLocalStorage` as described in
[implicit contexts](./contexts.md#implicit-contexts):

~~~~ typescript twoslash
import { AsyncLocalStorage } from "node:async_hooks";
import { configure } from "@logtape/logtape";
import { koaLogger } from "@logtape/koa";

await configure({
  sinks: {},
  loggers: [],
  contextLocalStorage: new AsyncLocalStorage(),
});

const middleware = koaLogger({ context: true });
~~~~

The context is established even when `skip` suppresses the request log, so
application logs inside the skipped request can still carry the same request
ID.

You can customize request ID headers and include additional request fields:

~~~~ typescript twoslash
import { koaLogger } from "@logtape/koa";
// ---cut-before---
const middleware = koaLogger({
  context: {
    requestId: {
      headerNames: ["x-correlation-id", "x-request-id"],
      responseHeader: "x-request-id",
    },
    include: ["requestId", "method", "path", "remoteAddr"],
    enrich: (ctx) => ({ route: ctx.path }),
  },
});
~~~~

### Completion log levels

By default, every request log record uses the `level` option.  To choose
the level from the response outcome instead, pass a `completionLevel`
callback.  It receives the Koa context and a `RequestCompletion` object with
the `status` and `responseTime`, and returns a log level:

~~~~ typescript twoslash
import { koaLogger } from "@logtape/koa";
// ---cut-before---
const middleware = koaLogger({
  completionLevel: (ctx, { status, responseTime }) =>
    status >= 500 ? "error" : responseTime > 1000 ? "warning" : "info",
});
~~~~

The callback is called after the downstream middleware resolves, after
`skip`, and receives the same values whichever `format` is used.  It is not
used for `logRequest: true` logs, which are written before the outcome is
known; those always use `level`.

When a downstream middleware throws, the error propagates through
`koaLogger()` to Koa's error handling and no request log record is written, as
before.  To log failed requests, register an error-handling middleware after
`koaLogger()` so that the request resolves with its final status:

~~~~ typescript twoslash
import Koa from "koa";
import { koaLogger } from "@logtape/koa";
// ---cut-before---
const app = new Koa();
app.use(koaLogger({
  completionLevel: (ctx, { status }) => status >= 500 ? "error" : "info",
}));
app.use(async (ctx, next) => {
  try {
    await next();
  } catch {
    ctx.status = 500;
    ctx.body = "Internal Server Error";
  }
});
~~~~

Koa sends the response body after the middleware chain, so failures while
streaming the body are not observed.

If the callback throws or does not return a valid log level, for example
because it returns a promise, the failure is reported to the
[meta logger](./categories.md#meta-logger) and the record is written at
`level`.  The response is never affected.

### Predefined formats

The middleware supports structured presets and text presets:

 -  `"structured-combined"`: Structured request properties (default)
 -  `"structured-common"`: Structured request properties without
    `referrer`/`userAgent`
 -  `"combined"`: Deprecated alias for `"structured-combined"`
 -  `"common"`: Deprecated alias for `"structured-common"`
 -  `"morgan-combined"`: Morgan-compatible Apache combined access log output
 -  `"morgan-common"`: Morgan-compatible Apache common access log output
 -  `"dev"`: Concise output for development (e.g.,
    `GET /path 200 1.234 ms - 123`)
 -  `"short"`: Shorter format with remote address
 -  `"tiny"`: Minimal output

### Custom format function

You can also provide a custom format function that returns either a string
or an object with structured properties:

~~~~ typescript twoslash
import { koaLogger } from "@logtape/koa";
// ---cut-before---
const middleware = koaLogger({
  format: (ctx, responseTime) => ({
    method: ctx.method,
    path: ctx.path,
    status: ctx.status,
    duration: responseTime,
  }),
});
~~~~

### Structured logging output

When using the `"structured-combined"` format (default), the middleware logs
structured data that includes:

 -  `method`: HTTP request method
 -  `url`: Request URL
 -  `path`: Request path
 -  `status`: HTTP response status code
 -  `responseTime`: Response time in milliseconds
 -  `contentLength`: Response content-length
 -  `remoteAddr`: Remote client address
 -  `userAgent`: User-Agent header value
 -  `referrer`: Referrer header value

::: tip Proxy configuration

When your Koa application runs behind a reverse proxy, you need to set
`app.proxy = true` in your Koa configuration for `remoteAddr` to correctly
reflect the client's IP address from the `X-Forwarded-For` header.
See [Koa's proxy documentation][koa-proxy] for details.

:::

[koa-proxy]: https://koajs.com/#settings


SvelteKit
---------

[SvelteKit] can use LogTape in both server-side hooks and API routes.
Unlike Express, Elysia, Hono, and Koa, LogTape does not provide a dedicated
SvelteKit adapter.  Use hooks with `withContext()` for global request logging:

~~~~ typescript [src/hooks.server.ts] twoslash
import {
  configure,
  getConsoleSink,
  getLogger,
  withContext,
} from "@logtape/logtape";
import type { Handle } from "@sveltejs/kit";
import { AsyncLocalStorage } from "node:async_hooks";

await configure({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: ["sveltekit"], sinks: ["console"], lowestLevel: "info" }
  ],
  contextLocalStorage: new AsyncLocalStorage(),
});

const logger = getLogger(["sveltekit"]);

export const handle: Handle = async ({ event, resolve }) => {
  const requestId = crypto.randomUUID();
  const startTime = Date.now();

  return await withContext({
    requestId,
    method: event.request.method,
    url: event.url.pathname,
    userAgent: event.request.headers.get("user-agent")
  }, async () => {
    logger.info("Request started", {
      method: event.request.method,
      url: event.url.pathname,
      requestId
    });

    try {
      const response = await resolve(event);

      const duration = Date.now() - startTime;
      logger.info("Request completed", {
        status: response.status,
        duration,
        requestId
      });

      return response;
    } catch (error) {
      const duration = Date.now() - startTime;

      logger.error("Request error", {
        error: {
          name: error instanceof Error ? error.name : "Unknown",
          message: error instanceof Error ? error.message : String(error)
        },
        duration,
        requestId
      });

      throw error;
    }
  });
};
~~~~

And in individual API routes:

~~~~ typescript [src/routes/api/users/+server.ts] twoslash
import { getLogger } from "@logtape/logtape";
import { json, type RequestHandler } from "@sveltejs/kit";

const logger = getLogger(["sveltekit", "api"]);

export const GET: RequestHandler = async ({ request }) => {
  logger.info("Users API called");

  try {
    const users = await getUsers();

    logger.info("Users retrieved successfully", {
      count: users.length
    });

    return json(users);
  } catch (error) {
    logger.error("Failed to retrieve users", {
      error: error instanceof Error ? error.message : String(error)
    });

    return json({ error: "Internal server error" }, { status: 500 });
  }
};

async function getUsers(): Promise<any[]> {
  return [];
}
~~~~

[SvelteKit]: https://svelte.dev/docs/kit


Third-party log integration
---------------------------

*This API is available since LogTape 1.1.0.*

When integrating logs from external systems, you may want to preserve their
original timestamps and metadata. LogTape provides the `Logger.emit()` method
for this purpose, giving you full control over log record fields.

### Basic usage

The `Logger.emit()` method accepts a log record without the category field:

~~~~ typescript twoslash
const externalLog = {
  id: "evt-12345",
  timestamp: 1712345678901, // Original event timestamp
  level: "info", // External log level
  message: "External system event",
  // Additional metadata from the external system
  metadata: {
    userId: "user-67890",
    operation: "data-sync"
  }
};
// ---cut-before---
import { getLogger } from "@logtape/logtape";

const logger = getLogger(["my-app", "external"]);

// Forward external log with preserved timestamp
logger.emit({
  timestamp: externalLog.timestamp,
  level: "info",
  message: ["External system event"],
  rawMessage: "External system event",
  properties: {
    source: "external-service",
    eventId: externalLog.id,
  },
});
~~~~


Best practices
--------------

1.  *Request ID correlation*: Always generate and use request IDs to correlate
    logs across your application:

    ~~~~ typescript
    const requestId = crypto.randomUUID(); // Preferred method
    // For environments without crypto.randomUUID():
    const requestId = Math.random().toString(36).substring(2, 11);
    ~~~~

2.  *Context management*: Use [`withContext()`](./contexts.md#implicit-contexts)
    to automatically include request metadata in all logs within the request
    scope.

3.  *Error handling*: Always log errors with structured information including
    exception object and request context.

4.  *Performance monitoring*: Log request duration and response sizes to monitor
    application performance.

5.  *Security considerations*: Be careful not to log sensitive information like
    passwords, tokens, or personal data.
    Use the [*@logtape/redaction*](./redaction.md) package for data sanitization
    patterns.

6.  *Environment-specific configuration*: Configure different log levels and
    sinks for development vs production environments to balance verbosity with
    performance.

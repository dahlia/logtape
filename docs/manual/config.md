Configuration
=============

> [!WARNING]
> If you are authoring a library, you should not set up LogTape in the library
> itself.  It is up to the application to set up LogTape.
>
> See also [*Using in libraries*](./library.md).

Setting up LogTape for your application is a crucial step in implementing
effective logging.  The `configure()` function is your main tool for this task.
Let's explore how to use it to tailor LogTape to your specific needs.

At its core, configuring LogTape involves three main components:

 -  [*Sinks*](./sinks.md): Where your logs will be sent
 -  [*Filters*](./filters.md): Rules for which logs should be processed
 -  *Loggers*: The logging instances for different parts of your application

Here's a simple configuration to get you started:

~~~~ typescript twoslash
import { configure, getConsoleSink } from "@logtape/logtape";

await configure({
  sinks: {
    console: getConsoleSink(),
  },
  loggers: [
    {
      category: "my-app",
      lowestLevel: "info",
      sinks: ["console"],
    },
  ],
});
~~~~

This setup will log all `"info"` level and above messages from the `["my-app"]`
&nbsp;[category](./categories.md) to the console.

> [!TIP]
> Want to avoid the `await`?  Check out the
> [*Synchronous configuration*](#synchronous-configuration) section.


Crafting your configuration
---------------------------

> [!NOTE]
> The `configure()` is an asynchronous function.  Always use `await` or handle
> the returned `Promise` appropriately.

### Setting up sinks

[Sinks](./sinks.md) determine where your logs end up. You can have multiple
sinks for different purposes:

~~~~ typescript twoslash
// @noErrors: 2345
import { getFileSink } from "@logtape/file";
import { configure, getConsoleSink } from "@logtape/logtape";

await configure({
  sinks: {
    console: getConsoleSink(),
    file: getFileSink("app.log"),
    errorFile: getFileSink("error.log"),
  },
  // ... rest of configuration
});
~~~~

### Defining filters

[Filters](./filters.md) allow you to fine-tune which logs are processed. They
can be based on log levels, content, or custom logic:

~~~~ typescript twoslash
// @noErrors: 2345
import { configure } from "@logtape/logtape";
// ---cut-before---
await configure({
  // ... sinks configuration
  filters: {
    noDebug(record) {
      return record.level !== "debug";
    },
    onlyErrors(record) {
      return record.level === "error" || record.level === "fatal";
    },
    containsUserData(record) {
      return record.message.some(
        part => typeof part === "string" && part.includes("user")
      );
    },
  },
  // ... loggers configuration
});
~~~~

### Configuring loggers

Loggers are where you bring everything together.  You can set up different
loggers for different parts of your application:

~~~~ typescript twoslash
// @noErrors: 2345
import { configure } from "@logtape/logtape";
// ---cut-before---
await configure({
  // ... sinks and filters configuration
  loggers: [
    {
      category: "my-app",
      lowestLevel: "info",
      sinks: ["console"],
    },
    {
      category: ["my-app", "database"],
      lowestLevel: "debug",
      sinks: ["file"],
      filters: ["noDebug"],
    },
    {
      category: ["my-app", "user-service"],
      lowestLevel: "info",
      sinks: ["file"],
      filters: ["containsUserData"],
    },
  ],
});
~~~~

For severity levels,
see [*Configuring severity levels*](./levels.md#configuring-severity-levels).

> [!NOTE]
> By default, loggers inherit the sinks that their ancestors have enabled for
> each record's level.  Each ancestor's `lowestLevel` remains in effect.  You
> can skip those inherited sinks by specifying the
> `parentSinks: "override"` option, or inherit ancestors' sinks without their
> `lowestLevel` thresholds by specifying the `parentSinks: "forward"` option
> (available since LogTape 2.4.0).

> [!TIP]
> During development, the `captureSourceLocation: true` option of a logger
> (available since LogTape 2.4.0) records where each logging call was made,
> so that formatters can show it.  See [*Showing where log records come
> from*](./debug.md#showing-where-log-records-come-from).

> [!WARNING]
> Defining loggers with the same category is disallowed.  If there are
> duplicate categories, LogTape will throw a `ConfigError` when you call
> `configure()`.

### Disposal of resources

If sinks or filters implement the `Disposal` or `AsyncDisposal` interface,
they will be properly disposed when
[resetting the configuration](#reconfiguration) or when the application exits.


Advanced configuration techniques
---------------------------------

### Using environment variables

It's often useful to change your logging configuration based on the environment.
Here's how you might do that:

::: code-group

~~~~ typescript{1,6,11-12} twoslash [Deno]
import { getFileSink } from "@logtape/file";
import { configure, getConsoleSink } from "@logtape/logtape";
// ---cut-before---
const isDevelopment = process.env.NODE_ENV === "development";

await configure({
  sinks: {
    console: getConsoleSink(),
    file: getFileSink(isDevelopment ? "dev.log" : "prod.log"),
  },
  loggers: [
    {
      category: "my-app",
      lowestLevel: isDevelopment ? "trace" : "info",
      sinks: isDevelopment ? ["console", "file"] : ["file"],
    },
  ],
});
~~~~

~~~~ typescript{1,6,11-12} twoslash [Node.js]
import "@types/node";
import process from "node:process";
import { getFileSink } from "@logtape/file";
import { configure, getConsoleSink } from "@logtape/logtape";
// ---cut-before---
const isDevelopment = process.env.NODE_ENV === "development";

await configure({
  sinks: {
    console: getConsoleSink(),
    file: getFileSink(isDevelopment ? "dev.log" : "prod.log"),
  },
  loggers: [
    {
      category: "my-app",
      lowestLevel: isDevelopment ? "trace" : "info",
      sinks: isDevelopment ? ["console", "file"] : ["file"],
    },
  ],
});
~~~~

:::

### Reconfiguration

Remember that calling `configure()` with `reset: true` option will reset any
existing configuration.  If you need to change the configuration at runtime,
you can call `configure()` again with `reset: true` and the new settings:

~~~~ typescript twoslash
import { type Config, configure } from "@logtape/logtape";
const initialConfig = {} as unknown as Config<string, string>;
// ---cut-before---
// Initial configuration
await configure(initialConfig);

// Later in your application...
await configure({
  reset: true,
  ...initialConfig,
  loggers: [
    ...initialConfig.loggers,
    {
      category: "new-feature",
      lowestLevel: "debug",
      sinks: ["console"],
    },
  ],
});
~~~~

Or you can explicitly call `reset()` to clear the existing configuration:

~~~~ typescript twoslash
import { type Config } from "@logtape/logtape";
const initialConfig = {} as unknown as Config<string, string>;
// ---cut-before---
import { configure, reset } from "@logtape/logtape";

await configure(initialConfig);

// Later in your application...

reset();
~~~~


Synchronous configuration
-------------------------

*This API is available since LogTape 0.9.0.*

If you prefer to configure LogTape synchronously, you can use
the `configureSync()` function instead:

~~~~ typescript twoslash
import { configureSync, getConsoleSink } from "@logtape/logtape";

configureSync({
  sinks: {
    console: getConsoleSink(),
  },
  loggers: [
    {
      category: "my-app",
      lowestLevel: "info",
      sinks: ["console"],
    },
  ],
});
~~~~

> [!CAUTION]
> However, be aware that synchronous configuration has some limitations:
> You cannot use sinks or filters that require asynchronous disposal, i.e.,
> those that implement the `AsyncDisposal` interface.  For example, among
> the built-in sinks, [stream sinks](./sinks.md#stream-sink) requires
> asynchronous disposal.
>
> That said, you still can use sinks or filters that require synchronous
> disposal, i.e., those that implement the `Disposal` interface.

Likewise, you can use `resetSync()` to reset the configuration synchronously:

~~~~ typescript twoslash
import { resetSync } from "@logtape/logtape";

resetSync();
~~~~

> [!CAUTION]
> The `configure()`–`reset()` and `configureSync()`–`resetSync()` APIs have
> to be paired and should not be mixed.  If you use `configure()` to set up
> LogTape, you should use `reset()` to reset it.  If you use `configureSync()`,
> you should use `resetSync()`.


Scoped configuration
--------------------

*This API is available since LogTape 2.3.0.*

Most applications should call `configure()` once near the entry point and keep
that process-wide logging policy in place.  Sometimes you need a temporary
policy for one execution flow instead.  For example, a test helper may want to
collect debug logs only while a test case runs, or a diagnostic block may want
to send one request's logs to a separate sink.

Use `withConfig()` for these cases:

~~~~ typescript twoslash
// @noErrors: 2307
import { AsyncLocalStorage } from "node:async_hooks";
import {
  configure,
  getConsoleSink,
  getLogger,
  withConfig,
} from "@logtape/logtape";

await configure({
  sinks: {
    console: getConsoleSink(),
  },
  loggers: [
    {
      category: "my-app",
      lowestLevel: "info",
      sinks: ["console"],
    },
    {
      category: ["logtape", "meta"],
      lowestLevel: "warning",
      sinks: ["console"],
    },
  ],
  contextLocalStorage: new AsyncLocalStorage(),
});

await withConfig({
  sinks: {
    debug: getConsoleSink(),
  },
  loggers: [
    {
      category: "my-app",
      lowestLevel: "debug",
      sinks: ["debug"],
    },
  ],
}, async () => {
  getLogger("my-app").debug("This is visible only in this async scope.");
});

getLogger("my-app").debug("This uses the process-wide configuration again.");
~~~~

`withConfig()` does not reconfigure LogTape globally.  It stores a scoped
configuration in the current context-local storage, runs the callback, and then
disposes the sinks and filters owned by that scoped configuration when the
callback's return value settles.  Logs emitted by the callback, and by async
work that the callback returns or awaits, use the scoped configuration.  Logs
outside the callback continue to use the process-wide configuration.

If the callback starts async work that continues after the callback has
finished, LogTape does not keep using the disposed scoped configuration in that
work.  Later logs fall back to the nearest still-active outer scoped
configuration, or to the process-wide configuration if there is no active outer
scope.

Because scoped configuration is carried by context-local storage, LogTape must
already be configured with the `~Config.contextLocalStorage` option.  If
LogTape is not configured, or if the global configuration does not provide a
context-local storage, `withConfig()` throws a `ConfigError`.  The
context-local storage belongs to the process-wide configuration; a scoped
configuration changes logging policy, not the mechanism used to carry scoped
state.

> [!CAUTION]
> Scoped configuration is reliable only when the active LogTape logger
> implementation in the current runtime also supports it.  If multiple
> versions of LogTape are loaded into the same runtime, older versions may
> share the global root logger but do not share scoped configuration state or
> mutation guards.  Configure LogTape from one version, preferably the newest
> one, and avoid calling `configure()`, `reset()`, or `dispose()` from another
> loaded version while scoped configuration is in use.

The scoped configuration is a full override while it is active.  It does not
merge with the process-wide configuration:

 -  Sinks and filters from the process-wide configuration are not inherited.
 -  The meta logger is not automatically routed to the default console sink.
 -  If you want meta logs inside the scope, configure a `["logtape"]` or
    `["logtape", "meta"]` logger in the scoped configuration.

Nested scopes are allowed.  An inner `withConfig()` overrides the outer scoped
configuration for its callback, and the outer scoped configuration becomes
active again when the inner callback finishes:

~~~~ typescript twoslash
import { getConsoleSink, getLogger, withConfig } from "@logtape/logtape";

await withConfig({
  sinks: { outer: getConsoleSink() },
  loggers: [{ category: "my-app", lowestLevel: "info", sinks: ["outer"] }],
}, async () => {
  getLogger("my-app").info("Uses the outer scoped configuration.");

  await withConfig({
    sinks: { inner: getConsoleSink() },
    loggers: [{ category: "my-app", lowestLevel: "debug", sinks: ["inner"] }],
  }, async () => {
    getLogger("my-app").debug("Uses the inner scoped configuration.");
  });

  getLogger("my-app").info("Uses the outer scoped configuration again.");
});
~~~~

Scoped configuration uses the same context-local storage as
[`withContext()`](./contexts.md) and
[`withCategoryPrefix()`](./categories.md#category-prefix), but it uses a
separate internal key.  That means implicit properties and category prefixes
continue to work inside `withConfig()`:

~~~~ typescript twoslash
import {
  getConsoleSink,
  getLogger,
  withCategoryPrefix,
  withConfig,
  withContext,
} from "@logtape/logtape";

await withContext({ requestId: "req-1" }, async () => {
  await withCategoryPrefix("tenant-a", async () => {
    await withConfig({
      sinks: { console: getConsoleSink() },
      loggers: [
        {
          category: ["tenant-a", "my-app"],
          lowestLevel: "debug",
          sinks: ["console"],
        },
      ],
    }, async () => {
      getLogger("my-app").debug("Includes the request ID and prefix.");
    });
  });
});
~~~~

While a scoped configuration is active, LogTape rejects process-wide state
changes.  Calling `configure()`, `configureSync()`, `reset()`, `resetSync()`,
`dispose()`, or `disposeSync()` inside the callback throws `ConfigError`.
If you need another temporary policy, use nested `withConfig()` instead.
`drain()` is allowed inside the callback, and drains the sinks of the
innermost active scoped configuration instead of the process-wide ones.  See
also the [*Draining sinks* section](./sinks.md#draining-sinks).

`getConfig()` always returns the process-wide configuration.  It is not an
“effective configuration” API, and it does not return the scoped configuration
currently active in the context.  Use it when you need to inspect the global
configuration that was installed with `configure()`, not to discover the
temporary policy selected by `withConfig()`.

If the scoped sinks or filters implement `AsyncDisposable` or `Disposable`,
`withConfig()` disposes them when the callback finishes.  If the callback fails
and disposal also fails, LogTape throws an `AggregateError` that contains both
the callback error and the disposal error.

### Synchronous scoped configuration

Use `withConfigSync()` when the callback and all scoped resources are
synchronous:

~~~~ typescript twoslash
import { getConsoleSink, getLogger, withConfigSync } from "@logtape/logtape";

withConfigSync({
  sinks: {
    console: getConsoleSink(),
  },
  loggers: [
    {
      category: "my-app",
      lowestLevel: "debug",
      sinks: ["console"],
    },
  ],
}, () => {
  getLogger("my-app").debug("Scoped synchronous log.");
});
~~~~

Like `configureSync()`, `withConfigSync()` cannot use sinks or filters that
implement `AsyncDisposable`, and the callback must not return a promise.  Use
`withConfig()` when the callback or scoped resources need asynchronous work or
asynchronous disposal.


Browser and SPA environments
----------------------------

LogTape works seamlessly in browser environments, including Single Page
Applications (SPAs).  The key principle is simple: *configure LogTape before
your application starts*.  This doesn't require top-level `await`—you can use
`configureSync()` at your application's entry point.

### The recommended pattern

The most reliable approach is to create a dedicated configuration file and
import it *first* in your entry point.  This pattern is widely used by other
SDKs like [Sentry] and analytics libraries:

::: code-group

~~~~ typescript twoslash [setup.ts]
import { configureSync, getConsoleSink } from "@logtape/logtape";

configureSync({
  sinks: {
    console: getConsoleSink(),
  },
  loggers: [
    {
      category: "my-app",
      lowestLevel: "debug",
      sinks: ["console"],
    },
  ],
});
~~~~

~~~~ typescript [main.ts]
// Configuration must be imported first!
import "./setup";

import { App } from "./App";
// ... rest of your application
~~~~

:::

This pattern ensures that:

 -  LogTape is configured before any logging calls are made
 -  The configuration runs synchronously during module evaluation
 -  No top-level `await` is needed

[Sentry]: https://docs.sentry.io/platforms/javascript/

### React

In React applications, configure LogTape before calling `createRoot()`:

~~~~ tsx [main.ts]
import "./setup";  // Import configuration first

import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(<App />);
~~~~

Or configure inline if you prefer:

~~~~ tsx [main.ts]
import { configureSync, getConsoleSink } from "@logtape/logtape";
import { createRoot } from "react-dom/client";
import { App } from "./App";

// Configure before rendering
configureSync({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: "my-app", lowestLevel: "info", sinks: ["console"] },
  ],
});

createRoot(document.getElementById("root")!).render(<App />);
~~~~

### Vue

In Vue applications, configure LogTape before calling `app.mount()`.
This aligns with Vue's own guidance: *“Make sure to apply all app
configurations before mounting the app!”*

~~~~ typescript [main.ts]
import "./setup";  // Import configuration first

import { createApp } from "vue";
import App from "./App.vue";

const app = createApp(App);
// ... register plugins, components, etc.
app.mount("#app");
~~~~

Or configure inline:

~~~~ typescript [main.ts]
import { configureSync, getConsoleSink } from "@logtape/logtape";
import { createApp } from "vue";
import App from "./App.vue";

// Configure before mounting
configureSync({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: "my-app", lowestLevel: "info", sinks: ["console"] },
  ],
});

const app = createApp(App);
app.mount("#app");
~~~~

### Next.js

For Next.js applications, you can use the [`instrumentation-client.js`] file
for client-side initialization:

~~~~ typescript twoslash [instrumentation-client.ts]
import { configureSync, getConsoleSink } from "@logtape/logtape";

configureSync({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: "my-app", lowestLevel: "info", sinks: ["console"] },
  ],
});
~~~~

For server-side logging, use the standard [`instrumentation.js`] file with
the `register()` function.

With [Cache Components] enabled, Next.js can stop prerendering when LogTape
calls `Date.now()` to create a log record. If you log during prerendering, set
`timestamp` in your server configuration to use the
[clock Next.js recommends for telemetry]. Make sure the configuration runs
before the first log call, including during `next build`.

Use the module below as the sole server-side configuration point for this
setup. Import its logger from the server components that use it. If you also
initialize logging in `register()`, import the same module there instead of
configuring LogTape a second time:

~~~~ typescript twoslash [lib/logging.ts]
import { configureSync, getConsoleSink, getLogger } from "@logtape/logtape";

configureSync({
  timestamp: () => Math.floor(performance.timeOrigin + performance.now()),
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: "my-app", lowestLevel: "info", sinks: ["console"] },
  ],
});

export const logger = getLogger("my-app");
~~~~

Both `configure()` and `configureSync()` accept `timestamp`, a synchronous
callback that returns milliseconds since the Unix epoch. If omitted, LogTape
calls `Date.now()`. The example uses the same clock for prerendering and for
ordinary server requests. Its timestamps do not reflect later adjustments to
the system clock. The option does not change timers used internally by sinks.
For example, a `fingersCrossed()` sink can still interrupt prerendering
because it calls `Date.now()` when a record triggers a buffer flush or passes
through an already triggered buffer with the default `afterTrigger` setting.

[`instrumentation-client.js`]: https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation-client
[`instrumentation.js`]: https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation
[Cache Components]: https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents
[clock Next.js recommends for telemetry]: https://nextjs.org/docs/messages/blocking-prerender-current-time#for-telemetry-use-a-timing-api

### Common mistakes to avoid

> [!WARNING]
> *Don't configure LogTape inside libraries.*  If you're authoring a library,
> leave configuration to the application developer.  See
> [*Using in libraries*](./library.md) for details.

> [!WARNING]
> *Don't configure inside React components or Vue setup functions.*
> Configuration should happen once at application startup, not during
> component rendering.  Calling `configureSync()` inside components can lead
> to repeated configuration attempts and errors.


Best practices
--------------

1.  *Configure early*: Set up your LogTape configuration early in your
    application's lifecycle, ideally before any logging calls are made.
2.  [*Use categories wisely*](./categories.md): Create a logical hierarchy with
    your categories to make filtering and management easier.
3.  *Configure for different environments*: Have different configurations for
    development, testing, and production.
4.  *Don't overuse [filters](./filters.md)*: While powerful, too many filters
    can make your logging system complex and hard to maintain.
5.  *Monitor performance*: Be mindful of the performance impact of your logging,
    especially in production environments.


Configuration from objects
--------------------------

*This API is available since LogTape 2.0.0.*

While programmatic configuration with `configure()` is type-safe and powerful,
you may want to load logging configuration from external files like JSON, YAML,
or TOML. The `@logtape/config` package provides `configureFromObject()` for
this purpose.

### Installation

::: code-group

~~~~ sh [Deno]
deno add jsr:@logtape/config
~~~~

~~~~ sh [npm]
npm add @logtape/config
~~~~

~~~~ sh [pnpm]
pnpm add @logtape/config
~~~~

~~~~ sh [Yarn]
yarn add @logtape/config
~~~~

~~~~ sh [Bun]
bun add @logtape/config
~~~~

~~~~ sh [vlt]
vlt install @logtape/config
~~~~

:::

### Basic usage

~~~~ typescript twoslash
// @noErrors: 2307
import { configureFromObject } from "@logtape/config";
import { readFile } from "node:fs/promises";

const config = JSON.parse(await readFile("./logtape.json", "utf-8"));
await configureFromObject(config);
~~~~

### Configuration schema

#### Sinks

~~~~ json
{
  "sinks": {
    "console": {
      "type": "#console()"
    },
    "file": {
      "type": "@logtape/file#getFileSink()",
      "path": "/var/log/app.log"
    }
  }
}
~~~~

#### Module reference syntax

The `type` field uses a special syntax to reference modules and exports:

| Format            | Description                          |
| ----------------- | ------------------------------------ |
| `#shorthand()`    | Built-in shorthand, factory function |
| `#shorthand`      | Built-in shorthand, direct value     |
| `module#export()` | Named export, factory function       |
| `module#export`   | Named export, direct value           |
| `module()`        | Default export, factory function     |
| `module`          | Default export, direct value         |

The `()` suffix indicates that the export is a factory function that should
be called with the remaining configuration options as its argument.

#### Built-in shorthands

| Shorthand    | Maps to                                  |
| ------------ | ---------------------------------------- |
| `#console`   | `@logtape/logtape#getConsoleSink`        |
| `#stream`    | `@logtape/logtape#getStreamSink`         |
| `#text`      | `@logtape/logtape#getTextFormatter`      |
| `#ansiColor` | `@logtape/logtape#getAnsiColorFormatter` |
| `#jsonLines` | `@logtape/logtape#getJsonLinesFormatter` |
| `#logfmt`    | `@logtape/logtape#getLogfmtFormatter`    |

#### Formatters

~~~~ json
{
  "sinks": {
    "console": {
      "type": "#console()",
      "formatter": {
        "type": "#ansiColor()",
        "timestamp": "date-time-tz"
      }
    }
  }
}
~~~~

Or use a shorthand string:

~~~~ json
{
  "sinks": {
    "file": {
      "type": "@logtape/file#getFileSink()",
      "path": "/var/log/app.log",
      "formatter": "#jsonLines()"
    }
  }
}
~~~~

#### Loggers

~~~~ json
{
  "loggers": [
    {
      "category": ["myapp"],
      "sinks": ["console", "file"],
      "lowestLevel": "info"
    },
    {
      "category": ["myapp", "database"],
      "lowestLevel": "debug"
    }
  ]
}
~~~~

A logger can also have `"parentSinks"` and, for development,
`"captureSourceLocation": true` (available since LogTape 2.4.0), which work
the same as the `parentSinks` and `captureSourceLocation` options of
`configure()`.

### Complete example

#### JSON

~~~~ json
{
  "sinks": {
    "console": {
      "type": "#console()",
      "formatter": {
        "type": "#ansiColor()",
        "timestamp": "date-time-tz"
      }
    },
    "file": {
      "type": "@logtape/file#getFileSink()",
      "path": "/var/log/app.log",
      "formatter": "#jsonLines()"
    }
  },
  "loggers": [
    {
      "category": ["myapp"],
      "sinks": ["console", "file"],
      "lowestLevel": "info"
    }
  ]
}
~~~~

#### YAML

~~~~ yaml
sinks:
  console:
    type: "#console()"
    formatter:
      type: "#ansiColor()"
      timestamp: date-time-tz

  file:
    type: "@logtape/file#getFileSink()"
    path: /var/log/app.log
    formatter: "#jsonLines()"

loggers:
- category: [myapp]
  sinks: [console, file]
  lowestLevel: info
~~~~

### Error handling

By default, `configureFromObject()` throws a `ConfigError` when it encounters
invalid configuration. You can change this behavior with the `onInvalidConfig`
option:

~~~~ typescript twoslash
// @noErrors: 2307
import { configureFromObject } from "@logtape/config";
const config = {};
// ---cut-before---
await configureFromObject(config, {
  onInvalidConfig: "warn"  // Apply valid parts, log warnings
});
~~~~

In `"warn"` mode:

 -  Only the minimal invalid parts are filtered out
 -  Valid sinks, filters, and loggers are still configured
 -  Warnings are logged to the meta logger (`["logtape", "meta"]`)
 -  If a logger references invalid sinks, the logger is still created but
    those sink references are skipped

This is useful in production environments where you'd rather have *some*
logging working than have the application crash due to a configuration error.

### Implicit context support

*This API is available since LogTape 2.2.0.*

To enable [implicit contexts](./contexts.md) with `configureFromObject()`, pass
the `contextLocalStorage` option:

~~~~ typescript twoslash
// @noErrors: 2307
import { AsyncLocalStorage } from "node:async_hooks";
import { configureFromObject } from "@logtape/config";
const config = {};
// ---cut-before---
await configureFromObject(config, {
  contextLocalStorage: new AsyncLocalStorage(),
});
~~~~

### Reconfiguration

To reset the existing configuration before applying the new one, you can use
the `reset` option:

~~~~ json
{
  "reset": true,
  "sinks": {
    // ...
  },
  "loggers": [
    // ...
  ]
}
~~~~

This is equivalent to calling `configure()` with `reset: true`.

### Module resolution notes

When specifying module paths in the `type` field (e.g., `module#export`),
please keep the following in mind:

Package names
:   You can use package names (e.g., `@logtape/file`)
    if they are installed in your `node_modules` or available in your runtime.

Absolute paths
:   You can use absolute file paths or `file://` URLs.

Relative paths
:   Relative paths (e.g., `./my-sink.ts`) are resolved
    relative to the `@logtape/config` package file, **not** your configuration
    file or current working directory. This is usually not what you want.
    Therefore, it is recommended to use absolute paths or package names.
    Alternatively, you can register your custom modules as
    [custom shorthands](#custom-shorthands).

### Environment variable expansion

Use the `expandEnvVars()` utility to expand environment variables before
configuring:

~~~~ typescript twoslash
// @noErrors: 2307
import { configureFromObject, expandEnvVars } from "@logtape/config";
import { readFile } from "node:fs/promises";

const config = JSON.parse(await readFile("./logtape.json", "utf-8"));
const expanded = expandEnvVars(config);
await configureFromObject(expanded);
~~~~

The default pattern matches `${VAR}` and `${VAR:default}`:

~~~~ json
{
  "sinks": {
    "file": {
      "type": "@logtape/file#getFileSink()",
      "path": "${LOG_PATH:/var/log/app.log}"
    }
  }
}
~~~~

### Custom shorthands

You can define custom shorthands to simplify your configuration:

~~~~ typescript twoslash
// @noErrors: 2307
import { configureFromObject } from "@logtape/config";
const config = {};
// ---cut-before---
await configureFromObject(config, {
  shorthands: {
    sinks: {
      file: "@logtape/file#getFileSink",
      rotating: "@logtape/file#getRotatingFileSink",
      custom: "./my-sinks#getCustomSink",
    },
    formatters: {
      pretty: "@logtape/pretty#getPrettyFormatter",
    }
  }
});
~~~~

Then use them in your configuration:

~~~~ json
{
  "sinks": {
    "app": {
      "type": "#file()",
      "path": "/var/log/app.log"
    }
  }
}
~~~~

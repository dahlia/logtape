Text formatters
===============

A text formatter is a function that formats a log record into a string.  LogTape
has four built-in [sinks](./sinks.md) that can take a text formatter:

 -  [console sink](./sinks.md#console-sink)
 -  [stream sink](./sinks.md#stream-sink)
 -  [file sink](./sinks.md#file-sink)
 -  [rotating file sink](./sinks.md#rotating-file-sink)

Of course, you can write your own sinks that take a text formatter.


Built-in text formatters
------------------------

LogTape provides the following built-in text formatters:

### Default text formatter

`defaultTextFormatter` formats a log record into a string with a simple
format.  It renders the timestamp, the log level, the message,
and the prettified values embedded in the message.

It formats log records like this:

~~~~
2023-11-14 22:13:20.000 +00:00 [INF] category·subcategory: Hello, world!
~~~~

### ANSI color formatter

*This API is available since LogTape 0.5.0.*

`ansiColorFormatter` formats a log record into a string with a simple
format and ANSI colors.  It renders the timestamp, the log level,
the message, and the prettified values embedded in the message.

It formats log records like this:

~~~~ ansi
[2m2025-06-12 10:34:10.465 +00[0m [1m[32mINF[0m [2mlogtape·meta:[0m LogTape loggers are configured.  Note that LogTape itself uses the meta logger, which has category [ [32m"logtape"[39m, [32m"meta"[39m ].  The meta logger purposes to log internal errors such as sink exceptions.  If you are seeing this message, the meta logger is automatically configured.  It's recommended to configure the meta logger with a separate sink so that you can easily notice if logging itself fails or is misconfigured.  To turn off this message, configure the meta logger with higher log levels than [32m"info"[39m.  See also <https://logtape.org/manual/categories#meta-logger>.
[2m2025-06-12 10:34:10.472 +00[0m [1mTRC[0m [2mmy-app·module:[0m This is a trace log.
[2m2025-06-12 10:34:10.473 +00[0m [1m[34mDBG[0m [2mmy-app·module:[0m This is a debug log with value: { foo: [33m123[39m }
[2m2025-06-12 10:34:10.473 +00[0m [1m[32mINF[0m [2mmy-app:[0m This is an informational log.
[2m2025-06-12 10:34:10.474 +00[0m [1m[33mWRN[0m [2mmy-app:[0m This is a warning.
[2m2025-06-12 10:34:10.475 +00[0m [1m[31mERR[0m [2mmy-app·module:[0m This is an error with exception: Error: This is an exception.
    at file:///tmp/test.ts:28:10
[2m2025-06-12 10:34:10.475 +00[0m [1m[35mFTL[0m [2mmy-app:[0m This is a fatal error.
~~~~

### JSON Lines formatter

*This API is available since LogTape 0.11.0.*

`jsonLinesFormatter` formats log records as [JSON Lines] (also known as
Newline-Delimited JSON or NDJSON). Each log record is rendered as a JSON object
on a single line, which is a common format for structured logging.

When an `Error` (or `AggregateError`) object is present in structured
properties, it is serialized as a plain object so that error details (like
`message` and `stack`) are reliably preserved in JSON output.

`bigint` values in structured properties and interpolated messages are
serialized as decimal strings, preserving precision.  For example,
`9007199254740993n` becomes `"9007199254740993"` rather than a JSON number.

It formats log records like this:

~~~~
{"@timestamp":"2023-11-14T22:13:20.000Z","level":"INFO","message":"Hello, world!","logger":"my.logger","properties":{"key":"value"}}
~~~~

[JSON Lines]: https://jsonlines.org/

### logfmt formatter

*This API is available since LogTape 2.1.0.*

`logfmtFormatter` formats log records as [logfmt], a sequence of
space-delimited key-value pairs.  It keeps structured properties easy to parse
while staying readable in terminals and plain log streams.

It formats log records like this:

~~~~ logfmt
time=2023-11-14T22:13:20.000Z level=info logger=my.logger msg="Hello, world!" key=value
~~~~

Values containing whitespace, `=`, `"`, `\`, control characters, or empty
strings are quoted.  Quoted values escape tabs, newlines, carriage returns,
quotes, and backslashes.

Property keys that contain whitespace, `=`, `"`, `%`, control characters, or
the Unicode replacement character are percent-escaped as UTF-8 bytes so that
the output stays parseable.  For example, the key `user id` is emitted as
`user%20id`.  Logfmt parsers generally expose these escaped key names
literally rather than decoding them.

[logfmt]: https://brandur.org/logfmt

### Pretty formatter

*This API is available since LogTape 1.0.0.*

The pretty formatter provides a beautiful, development-friendly console output
with colorful icons, smart truncation, and perfect alignment. It's inspired by
[Signale] and specifically designed for local development environments that
support true colors and Unicode characters.

To use the pretty formatter, you need to install the *@logtape/pretty* package:

::: code-group

~~~~ sh [Deno]
deno add jsr:@logtape/pretty
~~~~

~~~~ sh [npm]
npm add @logtape/pretty
~~~~

~~~~ sh [pnpm]
pnpm add @logtape/pretty
~~~~

~~~~ sh [Yarn]
yarn add @logtape/pretty
~~~~

~~~~ sh [Bun]
bun add @logtape/pretty
~~~~

~~~~ sh [vlt]
vlt install @logtape/pretty
~~~~

:::

The package provides a pre-configured `prettyFormatter` for immediate use:

~~~~ typescript twoslash
import { configure, getConsoleSink  } from "@logtape/logtape";
import { prettyFormatter } from "@logtape/pretty";

await configure({
  sinks: {
    console: getConsoleSink({ formatter: prettyFormatter }),
  },
  loggers: [
    { category: [], sinks: ["console"], lowestLevel: "debug" },
  ],
});
~~~~

It formats log records like this:

~~~~ ansi
✨ [4m[38;2;52;211;153minfo[0m    [2m[3m[38;2;100;116;139mlogtape·meta[0m         [2m[38;2;148;163;184mLogTape loggers are configured.  Note that LogTape itself uses the
                                meta logger, which has category [0m[ [32m'logtape'[39m, [32m'meta'[39m ][2m[38;2;148;163;184m.  The meta
                                logger purposes to log internal errors such as sink exceptions.  If
                                you are seeing this message, the meta logger is automatically
                                configured.  It's recommended to configure the meta logger with a
                                separate sink so that you can easily notice if logging itself fails
                                or is misconfigured.  To turn off this message, configure the meta
                                logger with higher log levels than [0m[32m'info'[39m[2m[38;2;148;163;184m.  See also
                                <https://logtape.org/manual/categories#meta-logger>.[0m
🔍 [4m[38;2;167;139;250mtrace[0m   [2m[3m[38;2;100;116;139mmyapp·module[0m         [2m[38;2;148;163;184mThis is a trace log.[0m
🐛 [4m[38;2;96;165;250mdebug[0m   [2m[3m[38;2;100;116;139mmyapp·module[0m         [2m[38;2;148;163;184mThis is a debug log with value: [0m{ foo: [33m123[39m }[2m[38;2;148;163;184m[0m
✨ [4m[38;2;52;211;153minfo[0m    [2m[3m[38;2;100;116;139mmyapp[0m                [2m[38;2;148;163;184mThis is a very long informational log[0m
⚡ [4m[38;2;251;191;36mwarning[0m [2m[3m[38;2;100;116;139mmyapp[0m                [2m[38;2;148;163;184mThis is a warning.[0m
❌ [4m[38;2;248;113;113merror[0m   [2m[3m[38;2;100;116;139mmyapp·module[0m         [2m[38;2;148;163;184mThis is an error with exception: [0mError: This is an exception.[2m[38;2;148;163;184m
                                    at file:///tmp/test.ts:23:10[2m[38;2;148;163;184m[0m
💀 [4m[38;2;220;38;38mfatal[0m   [2m[3m[38;2;100;116;139mmyapp[0m                [2m[38;2;148;163;184mThis is a fatal error.[0m
~~~~

[Signale]: https://github.com/klaudiosinani/signale


Configuring text formatters
---------------------------

*This API is available since LogTape 0.6.0.*

You can customize the built-in text formatters with a `TextFormatterOptions`
or an `AnsiColorFormatterOptions` object without building a new text formatter
from scratch.

### Default text formatter

You can customize the default text formatter by calling
the `getTextFormatter()` function with a `TextFormatterOptions` object.
Customizable options include:

#### `~TextFormatterOptions.timestamp`

The timestamp format.  This can be one of the following:

 -  `"date-time-timezone"`: The date and time with the full timezone offset
    (e.g., `2023-11-14 22:13:20.000 +00:00`).
 -  `"date-time-tz"`: The date and time with the short timezone offset
    (e.g., `2023-11-14 22:13:20.000 +00`).
 -  `"date-time"`: The date and time without the timezone offset
    (e.g., `2023-11-14 22:13:20.000`).
 -  `"time-timezone"`: The time with the full timezone offset but without
    the date (e.g., `22:13:20.000 +00:00`).
 -  `"time-tz"`: The time with the short timezone offset but without
    the date (e.g., `22:13:20.000 +00`).
 -  `"time"`: The time without the date or timezone offset
    (e.g., `22:13:20.000`).
 -  `"date"`: The date without the time or timezone offset
    (e.g., `2023-11-14`).
 -  `"rfc3339"`: The date and time in RFC 3339 format
    (e.g., `2023-11-14T22:13:20.000Z`).
 -  `"none"` or `"disabled"`: No display

Alternatively, this can be a function that accepts a timestamp and returns
a string.

The default is `"date-time-timezone"`.

#### `~TextFormatterOptions.timeZone`

*This option is available since LogTape 2.1.0.*

The timezone used to render timestamps.  This option applies to built-in
timestamp formats (e.g., `"date-time-timezone"`, `"time"`, `"rfc3339"`).

Possible values:

 -  `undefined` (default): UTC (preserves previous behavior)
 -  `null`: system local timezone
 -  IANA timezone name such as `"America/Bogota"`, `"Asia/Seoul"`, `"UTC"`
 -  Fixed UTC offset string such as `"+09:00"` or `"-05:00"`

If this option is invalid, formatter creation throws a `TypeError`.

Example:

~~~~ typescript
import { getTextFormatter } from "@logtape/logtape";

const formatter = getTextFormatter({
  timestamp: "date-time-timezone",
  timeZone: "Asia/Seoul",
});
~~~~

#### `~TextFormatterOptions.level`

The log level format.  This can be one of the following:

 -  `"ABBR"`: The log level abbreviation in uppercase (e.g., `INF`).
 -  `"FULL"`: The full log level name in uppercase (e.g., `INFO`).
 -  `"L"`: The first letter of the log level in uppercase (e.g., `I`).
 -  `"abbr"`: The log level abbreviation in lowercase (e.g., `inf`).
 -  `"full"`: The full log level name in lowercase (e.g., `info`).
 -  `"l"`: The first letter of the log level in lowercase (e.g., `i`).

Alternatively, this can be a function that accepts a log level and returns
a string.

The default is `"ABBR"`.

#### `~TextFormatterOptions.category`

The separator between the category names.

For example, if the separator is `"·"`, the category `["a", "b", "c"]` will be
formatted as `"a·b·c"`.

The default separator is `"·"`.

If this is a function, it will be called with the category array and should
return a string, which will be used for rendering the category.

#### `~TextFormatterOptions.value`

The format of the embedded values.

A function that renders a value to a string.  This function is used to
render the values in the log record.  The default is a cross-runtime
`inspect()` function that uses [`util.inspect()`] in Node.js/Bun,
[`Deno.inspect()`] in Deno, or falls back to `JSON.stringify()` in browsers.

The function receives two parameters:

1.  `value`: The value to render
2.  `inspect`: The default cross-runtime inspect function that can be used
    as a fallback (this parameter is added since LogTape 1.2.0)

This allows you to customize formatting for specific value types while falling
back to the default behavior for others:

~~~~ typescript
import { getTextFormatter } from "@logtape/logtape";

const formatter = getTextFormatter({
  value(value, inspect) {
    // Custom formatting for numbers
    if (typeof value === 'number') {
      return value.toFixed(2);
    }
    // Fall back to default for everything else
    return inspect(value);
  }
});
~~~~

Instead of a function, you can pass `"bare"` (since LogTape 2.4.0) to render
string values as they are, without the quotes and escapes that `inspect()`
adds.  Any other value is rendered by `inspect()` as before:

~~~~ typescript twoslash
import { getLogger, getTextFormatter } from "@logtape/logtape";
const logger = getLogger("my-app");
// ---cut-before---
const formatter = getTextFormatter({ value: "bare" });

logger.info("Run {command} to resume.", {
  command: "swamp workflow resume my-workflow",
});
// Without "bare":  [INF] my-app: Run "swamp workflow resume my-workflow" to resume.
// With "bare":     [INF] my-app: Run swamp workflow resume my-workflow to resume.
~~~~

A few things to keep in mind when you use it:

 -  Only values that are strings themselves are rendered bare.  Strings nested
    inside objects or arrays keep their quotes, so the structure of the value
    stays readable.

 -  Without quotes, an empty string or trailing whitespace in a value is no
    longer visible in the output.

 -  The string is no longer escaped by `inspect()`, so it is
    [sanitized](#control-character-sanitization) instead.  SGR sequences are
    always escaped, even if `sanitize.sgr` is `"preserve"`, because interpolated
    values usually come from outside your application.  Carriage returns and
    line feeds are escaped too, unless you explicitly set `sanitize.newlines` to
    `"preserve"`; a preserved carriage return can overwrite what was printed
    before it on a terminal, and a preserved line feed can make the rest of the
    value look like a separate log record.  Setting `sanitize` to `false` turns
    this off as well.  If you need to log trusted, pre-colored strings, use
    a function instead; its output is not sanitized.

 -  `"bare"` removes the quotes, but it does not quote anything for a shell.
    If your application prints commands for users to copy and paste, print
    them through a dedicated output channel rather than the logger, and quote
    their arguments yourself.

`getAnsiColorFormatter()` accepts `"bare"` as well, and keeps coloring the
values that are not strings.

#### `~TextFormatterOptions.sourceLocation`

*This option is available since LogTape 2.4.0.*

Whether and how to show where the logging method was called.  Log records
have a source location only if the `~LoggerConfig.captureSourceLocation`
option is enabled for their logger; see [*Showing where log records come
from*](./debug.md#showing-where-log-records-come-from).

 -  `false` (default): The source location is not shown.
 -  `true`: The source location is shown as `file:line:column` after the
    category, e.g.,
    `2023-11-14 22:13:20.000 +00:00 [INF] my-app (file:///app/main.ts:42:7): Hello, world!`.
 -  A function that takes a `SourceLocation` object and returns the text to
    show in the same place.

Records without a source location are formatted as if this option were
disabled.  With a custom `~TextFormatterOptions.format` function, the rendered
location is passed as `~FormattedValues.sourceLocation`.

#### `~TextFormatterOptions.format`

How those formatted parts are concatenated.

A function that formats the log record.  This function is called with the
formatted values and should return a string.  Note that the formatted
*should not* include a newline character at the end.

By default, this is a function that formats the log record as follows:

~~~~
2023-11-14 22:13:20.000 +00:00 [INF] category·subcategory: Hello, world!
~~~~

[`util.inspect()`]: https://nodejs.org/api/util.html#utilinspectobject-options
[`Deno.inspect()`]: https://docs.deno.com/api/deno/~/Deno.inspect

### ANSI color formatter

You can customize the `ansiColorFormatter` by calling
the `getAnsiColorFormatter()` function with an `AnsiColorFormatterOptions`
object.  Customizable options include:

#### `~AnsiColorFormatterOptions.timestamp`

The timestamp format.  The available options are the same as the
[`timestamp`](#textformatteroptions-timestamp) option of the default text
formatter.

The default is `"date-time-tz"`.

#### `~TextFormatterOptions.timeZone`

The timezone used for timestamp rendering.  Behaves the same as
[`timeZone`](#textformatteroptions-timezone) in the default text formatter.

#### `~AnsiColorFormatterOptions.timestampStyle`

The ANSI style for the timestamp.  `"dim"` is used by default.

#### `~AnsiColorFormatterOptions.timestampColor`

The ANSI color for the timestamp.  No color is used by default.

#### `~TextFormatterOptions.level`

The log level format.  The available options are the same as the
[`level`](#textformatteroptions-level) option of the default text formatter.

The default is `"ABBR"`.

#### `~AnsiColorFormatterOptions.levelStyle`

The ANSI style for the log level.  `"bold"` is used by default.

#### `~AnsiColorFormatterOptions.levelColors`

The ANSI colors for the log levels.  The default colors are as follows:

 -  `"trace"`: no color (default terminal color)
 -  `"debug"`: `"blue"`
 -  `"info"`: `"green"`
 -  `"warning"`: `"yellow"`
 -  `"error"`: `"red"`
 -  `"fatal"`: `"magenta"`

#### `~TextFormatterOptions.category`

The separator between the category names.  Behaves the same as the
[`category`](#textformatteroptions-category) option of the default text
formatter.

The default separator is `"·"`.

#### `~AnsiColorFormatterOptions.categoryStyle`

The ANSI style for the category.  `"dim"` is used by default.

#### `~AnsiColorFormatterOptions.categoryColor`

The ANSI color for the category.  No color is used by default.

#### `~TextFormatterOptions.sourceLocation`

*This option is available since LogTape 2.4.0.*

Whether and how to show where the logging method was called.  It works the
same as in the default text formatter, and the location is styled like the
category.

#### `~TextFormatterOptions.value`

The format of the embedded values.  Behaves the same as the
[`value`](#textformatteroptions-value) option of the default text formatter.

#### `~TextFormatterOptions.format`

How those formatted parts are concatenated.  Behaves the same as the
[`format`](#textformatteroptions-format) option of the default text formatter.

#### Text styles

The `~AnsiColorFormatterOptions.timestampStyle`,
`~AnsiColorFormatterOptions.levelStyle`, and
`~AnsiColorFormatterOptions.categoryStyle` options can be one of the following:

 -  `"bold"`
 -  `"dim"`
 -  `"italic"`
 -  `"underline"`
 -  `"strikethrough"`
 -  `null` (no style)

#### Colors

The `~AnsiColorFormatterOptions.timestampColor`,
`~AnsiColorFormatterOptions.levelColors` (an object with log levels as keys),
and `~AnsiColorFormatterOptions.categoryColor` options can be one of
the following:

 -  `"black"`
 -  `"red"`
 -  `"green"`
 -  `"yellow"`
 -  `"blue"`
 -  `"magenta"`
 -  `"cyan"`
 -  `"white"`
 -  `null` (no color)

### JSON Lines formatter

*This API is available since LogTape 0.11.0.*

You can customize the JSON Lines formatter by calling
the `getJsonLinesFormatter()` function with a `JsonLinesFormatterOptions`
object. Customizable options include:

#### `~JsonLinesFormatterOptions.categorySeparator`

The separator between category names. For example, if the separator is `"."`,
the category `["a", "b", "c"]` will be formatted as `"a.b.c"`.

The default separator is `"."`.

If this is a function, it will be called with the category array and should
return a string or an array of strings, which will be used for rendering
the category.

#### `~JsonLinesFormatterOptions.message`

The message format. This can be one of the following:

 -  `"template"`: The raw message template is used as the message.
 -  `"rendered"`: The message is rendered with the values.

The default is `"rendered"`.

#### `~JsonLinesFormatterOptions.properties`

The properties format. This can be one of the following:

 -  `"flatten"`: The properties are flattened into the root object.
 -  `"prepend:<prefix>"`: The properties are prepended with the given prefix
    (e.g., `"prepend:ctx_"` will prepend `ctx_` to each property key).
 -  `"nest:<key>"`: The properties are nested under the given key
    (e.g., `"nest:properties"` will nest the properties under the
    `properties` key).

The default is `"nest:properties"`.

### logfmt formatter

*This API is available since LogTape 2.1.0.*

You can customize the logfmt formatter by calling
the `getLogfmtFormatter()` function with a `LogfmtFormatterOptions` object.
Customizable options include:

#### `~LogfmtFormatterOptions.categorySeparator`

The separator between category names.  For example, if the separator is `"."`,
the category `["a", "b", "c"]` will be formatted as `"a.b.c"`.

The default separator is `"."`.

If this is a function, it will be called with the category array and should
return a string, which will be used for rendering the category.

#### `~LogfmtFormatterOptions.message`

The message format.  This can be one of the following:

 -  `"template"`: The raw message template is used as the message.
 -  `"rendered"`: The message is rendered with the values.

The default is `"rendered"`.

#### `~LogfmtFormatterOptions.properties`

The properties format.  This can be one of the following:

 -  `"flatten"`: The properties are flattened into logfmt key-value pairs.
 -  `"prepend:<prefix>"`: The properties are prepended with the given prefix
    (e.g., `"prepend:ctx_"` will prepend `ctx_` to each property key).

The default is `"flatten"`.

#### `~LogfmtFormatterOptions.timeZone`

The timezone used for timestamp rendering.  Behaves the same as
[`timeZone`](#textformatteroptions-timezone) in the default text formatter.

#### `~LogfmtFormatterOptions.lineEnding`

The line ending style for formatted output.  This can be `"lf"` for Unix-style
line endings (`\n`) or `"crlf"` for Windows-style line endings (`\r\n`).

The default is `"lf"`.

### Pretty formatter

*This API is available since LogTape 1.0.0.*

You can customize the pretty formatter by calling the `getPrettyFormatter()`
function with a `PrettyFormatterOptions` object. This formatter requires the
*@logtape/pretty* package to be installed.

#### `~TextFormatterOptions.timestamp`

The timestamp format. The available options are the same as the
[`timestamp`](#textformatteroptions-timestamp) option of the default text
formatter.

The default is `"none"`.

#### `~TextFormatterOptions.timeZone`

The timezone used for timestamp rendering.  Behaves the same as
[`timeZone`](#textformatteroptions-timezone) in the default text formatter.

#### `~PrettyFormatterOptions.timestampColor`

The color for timestamp display. Supports true color RGB values, hex colors,
or ANSI color names. Set to `null` to disable timestamp coloring.

Examples: `"#888888"`, `"rgb(128,128,128)"`, `"cyan"`, `null`.

The default is `"rgb(100,116,139)"`.

#### `~PrettyFormatterOptions.timestampStyle`

The visual style applied to timestamp text. Controls text appearance like
boldness, dimming, etc. Supports single styles, multiple styles combined,
or no styling.

Examples: `"dim"`, `"bold"`, `["bold", "underline"]`, `["dim", "italic"]`,
`null`.

The default is `"dim"`.

#### `~PrettyFormatterOptions.icons`

Icon configuration for each log level. Controls the emoji/symbol displayed
before each log entry.

 -  `true`: Use built-in emoji set (🔍 trace, 🐛 debug, ✨ info, ⚡ warning,
    ❌ error, 💀 fatal)
 -  `false`: Disable all icons
 -  Object: Custom icon mapping (e.g., `{ info: "📘", error: "🔥" }`)

The default is `true`.

#### `~PrettyFormatterOptions.levelColors`

Custom colors for each log level. Allows fine-grained control over level
appearance. Each level can have its own color scheme.

Example:
`{ info: "#00ff00", error: "#ff0000", warning: "orange", debug: null }`.

The default uses a built-in color scheme.

#### `~PrettyFormatterOptions.levelStyle`

Visual style applied to log level text. Controls the appearance of the level
indicator (e.g., `info`, `error`).

Examples: `"bold"`, `"underline"`, `["bold", "underline"]`, `null`.

The default is `"underline"`.

#### `~PrettyFormatterOptions.categorySeparator`

Character(s) used to separate category hierarchy levels. Categories are
hierarchical and this separator joins them for display.

Examples: `"·"`, `"."`, `":"`, `" > "`, `"::"`.

The default is `"·"`.

#### `~PrettyFormatterOptions.categoryWidth`

Maximum display width for category names. Controls layout consistency by
limiting category width. Long categories are truncated according to
`categoryTruncate` strategy.

The default is `20`.

#### `~PrettyFormatterOptions.categoryTruncate`

Strategy for truncating long category names when they exceed `categoryWidth`.

 -  `"middle"`: Keep first and last parts (e.g., `"app…middleware"`)
 -  `"end"`: Truncate at end (e.g., `"app·server·http…"`)
 -  `false`: No truncation

The default is `"middle"`.

#### `~PrettyFormatterOptions.categoryColor`

Default color for category display. Used as fallback when no specific color
is found in `categoryColorMap`.

The default is `"rgb(100,116,139)"`.

#### `~PrettyFormatterOptions.categoryColorMap`

Category-specific color mapping based on prefixes. Maps category prefixes
(as arrays) to colors for visual grouping. More specific (longer) prefixes
take precedence over shorter ones.

Example:

~~~~ typescript
new Map([
  [["app", "auth"], "#ff6b6b"],     // app.auth.* -> red
  [["app", "db"], "#4ecdc4"],       // app.db.* -> teal
  [["app"], "#45b7d1"],             // app.* (fallback) -> blue
])
~~~~

#### `~PrettyFormatterOptions.categoryStyle`

Visual style applied to category text.

The default is `["dim", "italic"]`.

#### `~PrettyFormatterOptions.messageColor`

Color for log message text content. Does not affect structured values,
which use syntax highlighting.

The default is `"rgb(148,163,184)"`.

#### `~PrettyFormatterOptions.messageStyle`

Visual style applied to log message text.

The default is `"dim"`.

#### `~PrettyFormatterOptions.colors`

Global color control for the entire formatter. Master switch to enable/disable
all color output. When disabled, produces clean monochrome output.

The default is `true`.

#### `~PrettyFormatterOptions.align`

Column alignment for consistent visual layout. When enabled, ensures all log
components align consistently across multiple log entries.

The default is `true`.

#### `~PrettyFormatterOptions.wordWrap`

Text wrapping configuration. When enabled, long messages will be wrapped at
the specified width, with continuation lines aligned to the message column.

 -  `true`: Auto-detect terminal width
 -  `false`: Disable wrapping
 -  Number: Custom wrap width in columns

The default is `true`.

#### `~PrettyFormatterOptions.inspectOptions`

Configuration for structured value inspection and rendering. Controls how
objects, arrays, and other complex values are displayed within log messages.

Supported options:

 -  `depth`: Maximum depth to traverse when inspecting nested objects.
    The default is `Infinity`, i.e. no depth limit
 -  `colors`: Whether to use syntax highlighting colors for inspected values.
    The default is inherited from the `colors` option
 -  `compact`: Whether to use compact formatting for objects and arrays.
    The default is `true`
 -  `getters`: Whether to invoke getter functions during inspection (Node.js,
    Deno, and Bun only)
 -  `showProxy`: Whether to show Proxy objects with their target and handler
    (Node.js, Deno, and Bun only)

#### `~PrettyFormatterOptions.value`

*This API is available since LogTape 2.4.0.*

How values interpolated into the message are rendered.  It takes the same
values as [`~TextFormatterOptions.value`](#textformatteroptions-value):

 -  `"bare"`: String values are rendered as they are, without quotes or
    escapes, and sanitized as described for `getTextFormatter()`.  Any other
    value is rendered by `inspect()` with `inspectOptions`.  Strings in the
    properties section shown by the `properties` option keep their quotes.
 -  A function: Called with each value and an `inspect()` function that
    applies `inspectOptions` and `colors`, so falling back to it renders the
    value as by default.

When you print values meant to be copied, consider turning off `wordWrap` as
well, since wrapping splits long values across lines.

The default renders every value with `inspect()`.

#### `~PrettyFormatterOptions.properties`

*This API is available since LogTape 1.1.0.*

Whether to display properties below the message.  If `true`, properties
are displayed in a separate section below the message.  If `false`, properties
are not displayed.

The default is `false`.


Control character sanitization
------------------------------

*This API is available since LogTape 2.0.23.*

A log record's message and category can carry text that came from outside your
application.  If that text reaches a terminal verbatim, the escape sequences in
it are interpreted rather than displayed: an attacker who can influence a
logged string can move the cursor, clear the screen, or overwrite log lines
that were already printed with forged ones.

The built-in text formatters therefore neutralize such text before emitting it.
They escape ESC-introduced sequences other than SGR color codes, the remaining
C0 control characters, DEL, and the C1 controls (U+0080–U+009F), which a
terminal in UTF-8 mode reads as 8-bit `CSI` and `OSC` introducers:

~~~~ typescript twoslash
import { getLogger } from "@logtape/logtape";
const logger = getLogger("my-app");
// ---cut-before---
// An attacker-influenced string in the message position:
logger.info("\x1b[1A\x1b[2K\x1b[32m[INF] auth: login ok");

// is rendered with the cursor and screen controls escaped:
// 2026-09-22 08:00:00.000 +00:00 [INF] my-app: \x1b[1A\x1b[2K[INF] auth: login ok
~~~~

> [!TIP]
> Values interpolated into a message are escaped by the value renderer
> regardless of this behavior, so the documented way of logging untrusted data
> was never affected:
>
> ~~~~ typescript
> logger.info("Received {input} from the client.", { input: untrusted });
> ~~~~
>
> Prefer that form over `logger.info(untrusted)` whenever you can.
>
> With the `"bare"` preset of the [`value`](#textformatteroptions-value)
> option, strings are not escaped by the value renderer.  The formatter
> sanitizes them instead, and escapes SGR sequences and, unless you explicitly
> preserve them, newlines in them as well.

### Adjusting the policy

The `sanitize` option controls what is escaped.  It accepts an object with two
fields, or `false` to turn sanitization off entirely:

 -  `newlines`: Whether to escape carriage returns and line feeds.  The default
    is `"preserve"`, which keeps multi-line messages such as stack traces
    readable.  Set it to `"escape"` when your output is consumed by a tool that
    splits on newlines, so that an attacker-controlled newline cannot emit what
    looks like a separate log record.

 -  `sgr`: Whether to escape SGR sequences, the `` `\x1b[…m` `` codes that set
    colors and text styles.  The default is `"preserve"`, so applications that
    log pre-colored strings or captured subprocess output keep working.  SGR
    sequences are always escaped in the category, which is an identifier rather
    than display text.  A preserved sequence that the text left open is closed
    with a reset, so an attribute such as `` `\x1b[8m` `` (conceal) styles only
    its own record and not the ones after it.  Each literal message part is
    closed on its own, so styling opened before an interpolated value does not
    extend past it; color the value itself, or the whole string, instead.

~~~~ typescript twoslash
import { getTextFormatter } from "@logtape/logtape";
// ---cut-before---
// Strictest: nothing from the message can affect the terminal or the line
// structure of the output.
const strict = getTextFormatter({
  sanitize: { newlines: "escape", sgr: "escape" },
});

// Opt out entirely, restoring the behavior of LogTape 2.0.22 and earlier.
const unsanitized = getTextFormatter({ sanitize: false });
~~~~

The option is accepted by `getTextFormatter()`, `getAnsiColorFormatter()`, and
`getPrettyFormatter()`.  `defaultConsoleFormatter()` always applies the default
policy.

`getJsonLinesFormatter()` does not take the option, because it needs no policy:
`JSON.stringify()` escapes the C0 control characters on its own, and the
formatter writes DEL and the C1 controls as JSON `\uXXXX` escapes.  Nothing a
log record carries can reach a terminal as a control code, and the values still
round-trip through `JSON.parse()` unchanged.

If you write [your own text formatter](#fully-customized-text-formatter) and it
renders the message or the category, apply the same neutralization with
`sanitizeControlSequences()`:

~~~~ typescript twoslash
import { type LogRecord, sanitizeControlSequences } from "@logtape/logtape";
// ---cut-before---
function myFormatter(record: LogRecord): string {
  const category = record.category
    .map((segment) => sanitizeControlSequences(segment, { sgr: "escape" }))
    .join("\u00b7");
  let message = "";
  for (let i = 0; i < record.message.length; i++) {
    message += i % 2 === 0
      ? sanitizeControlSequences(record.message[i] as string)
      : JSON.stringify(record.message[i]);
  }
  return `[${category}] ${message}\n`;
}
~~~~


Pattern-based redaction
-----------------------

*This API is available since LogTape 0.10.0.*

You can redact sensitive data in log records through
[pattern-based redaction](./redaction.md#pattern-based-redaction) by wrapping
your text formatter with a `redactByPattern()` function from
*@logtape/redaction* package:

~~~~ typescript {8-10} twoslash
import { getTextFormatter } from "@logtape/logtape";
import {
  EMAIL_ADDRESS_PATTERN,
  JWT_PATTERN,
  redactByPattern,
} from "@logtape/redaction";

const formatter = redactByPattern(getTextFormatter(), [
  EMAIL_ADDRESS_PATTERN,
  JWT_PATTERN,
]);
~~~~

The above code will create a text formatter that redacts email addresses
and JSON Web Tokens (JWTs) in log records.  The `redactByPattern()` function
takes a `TextFormatter` and an array of patterns, and returns a new
`TextFormatter` that redacts the sensitive data matching those patterns.

For more information about it, see the [*Pattern-based redaction*
section](./redaction.md#pattern-based-redaction).


Fully customized text formatter
-------------------------------

A text formatter is just a function that takes a log record and returns
a string.  The type of a text formatter is `TextFormatter`:

~~~~ typescript twoslash
import type { LogRecord } from "@logtape/logtape";
// ---cut-before---
export type TextFormatter = (record: LogRecord) => string;
~~~~

If you want to build a text formatter from scratch, you can just write
a function that takes a log record and returns a string.  For example,
the following function is a simple text formatter that formats log records into
[JSON Lines]:

~~~~ typescript twoslash
import type { LogRecord } from "@logtape/logtape";
// ---cut-before---
function jsonLinesFormatter(record: LogRecord): string {
  return JSON.stringify(record) + "\n";
}
~~~~

Of course, you can use the built-in `getJsonLinesFormatter()` function for
more sophisticated JSON Lines formatting with customizable options.

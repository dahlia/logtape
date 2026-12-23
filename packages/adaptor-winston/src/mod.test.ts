import assert from "node:assert/strict";
import test from "node:test";
import winston from "winston";
import WinstonTransport from "winston-transport";
import { getWinstonSink, type Logger } from "./mod.ts";

interface LogEvent extends Record<string, unknown> {
  level: keyof Logger;
  message: string;
}

class BufferTransport extends WinstonTransport {
  readonly logs: LogEvent[];

  // deno-lint-ignore no-explicit-any
  constructor(ops?: any) {
    super(ops);
    this.logs = [];
  }

  override log(info: LogEvent, callback: () => void) {
    this.logs.push(info);
    if (callback) callback();
  }
}

test("getWinstonSink(): basic scenario", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    level: "silly",
    transports: [buffer],
  });
  const sink = getWinstonSink(logger);
  sink({
    category: ["test", "category"],
    level: "info",
    message: ["Test log: ", { foo: 123 }, ""],
    properties: { value: { foo: 123 } },
    rawMessage: "Test log: {value}",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  const log = buffer.logs[0];
  assert.strictEqual(log.level, "info");
  assert.strictEqual(log.message, "Test log: { foo: 123 }");
  assert.deepStrictEqual(log.value, { foo: 123 });
});

test("getWinstonSink(): default level mapping", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    level: "silly",
    transports: [buffer],
  });
  const sink = getWinstonSink(logger);

  const testCases = [
    { logTapeLevel: "trace", expectedWinstonLevel: "silly" },
    { logTapeLevel: "debug", expectedWinstonLevel: "debug" },
    { logTapeLevel: "info", expectedWinstonLevel: "info" },
    { logTapeLevel: "warning", expectedWinstonLevel: "warn" },
    { logTapeLevel: "error", expectedWinstonLevel: "error" },
    { logTapeLevel: "fatal", expectedWinstonLevel: "error" },
  ] as const;

  for (const { logTapeLevel, expectedWinstonLevel } of testCases) {
    buffer.logs.length = 0; // Clear buffer
    sink({
      category: [],
      level: logTapeLevel,
      message: [`${logTapeLevel} message`],
      properties: {},
      rawMessage: `${logTapeLevel} message`,
      timestamp: Date.now(),
    });
    assert.strictEqual(buffer.logs.length, 1);
    assert.strictEqual(buffer.logs[0].level, expectedWinstonLevel);
  }
});

test("getWinstonSink(): custom level mapping", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    level: "silly",
    transports: [buffer],
  });
  const sink = getWinstonSink(logger, {
    levelsMap: {
      "trace": "debug",
      "debug": "debug",
      "info": "info",
      "warning": "warn",
      "error": "error",
      "fatal": "error",
    },
  });

  sink({
    category: [],
    level: "trace",
    message: ["trace message"],
    properties: {},
    rawMessage: "trace message",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(buffer.logs[0].level, "debug");
});

test("getWinstonSink(): category disabled", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger, {
    category: false,
  });

  sink({
    category: ["app", "database"],
    level: "info",
    message: ["Database connected"],
    properties: {},
    rawMessage: "Database connected",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(buffer.logs[0].message, "Database connected");
});

test("getWinstonSink(): category with default formatting", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger, {
    category: true,
  });

  sink({
    category: ["app", "database"],
    level: "info",
    message: ["Database connected"],
    properties: {},
    rawMessage: "Database connected",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(
    buffer.logs[0].message,
    "app·database: Database connected",
  );
});

test("getWinstonSink(): category with custom separator", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger, {
    category: {
      separator: ".",
    },
  });

  sink({
    category: ["app", "database", "connection"],
    level: "info",
    message: ["Database connected"],
    properties: {},
    rawMessage: "Database connected",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(
    buffer.logs[0].message,
    "app.database.connection: Database connected",
  );
});

test("getWinstonSink(): category with different decorators", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });

  const decorators = [
    { decorator: "[]", expected: "[app·db] Message" },
    { decorator: "()", expected: "(app·db) Message" },
    { decorator: "<>", expected: "<app·db> Message" },
    { decorator: "{}", expected: "{app·db} Message" },
    { decorator: ":", expected: "app·db: Message" },
    { decorator: "-", expected: "app·db - Message" },
    { decorator: "|", expected: "app·db | Message" },
    { decorator: "/", expected: "app·db / Message" },
    { decorator: "", expected: "app·db Message" },
  ] as const;

  for (const { decorator, expected } of decorators) {
    buffer.logs.length = 0; // Clear buffer
    const sink = getWinstonSink(logger, {
      category: { decorator },
    });

    sink({
      category: ["app", "db"],
      level: "info",
      message: ["Message"],
      properties: {},
      rawMessage: "Message",
      timestamp: Date.now(),
    });
    assert.strictEqual(buffer.logs.length, 1);
    assert.strictEqual(buffer.logs[0].message, expected);
  }
});

test("getWinstonSink(): category at end position", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger, {
    category: {
      position: "end",
    },
  });

  sink({
    category: ["app", "db"],
    level: "info",
    message: ["Database connected"],
    properties: {},
    rawMessage: "Database connected",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(buffer.logs[0].message, "Database connected: app·db");
});

test("getWinstonSink(): category at end with different decorators", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });

  const decorators = [
    { decorator: "[]", expected: "Message [app·db]" },
    { decorator: "()", expected: "Message (app·db)" },
    { decorator: "<>", expected: "Message <app·db>" },
    { decorator: "{}", expected: "Message {app·db}" },
    { decorator: ":", expected: "Message: app·db" },
    { decorator: "-", expected: "Message - app·db" },
    { decorator: "|", expected: "Message | app·db" },
    { decorator: "/", expected: "Message / app·db" },
    { decorator: "", expected: "Message app·db" },
  ] as const;

  for (const { decorator, expected } of decorators) {
    buffer.logs.length = 0; // Clear buffer
    const sink = getWinstonSink(logger, {
      category: {
        position: "end",
        decorator,
      },
    });

    sink({
      category: ["app", "db"],
      level: "info",
      message: ["Message"],
      properties: {},
      rawMessage: "Message",
      timestamp: Date.now(),
    });
    assert.strictEqual(buffer.logs.length, 1);
    assert.strictEqual(buffer.logs[0].message, expected);
  }
});

test("getWinstonSink(): empty category", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger, {
    category: true,
  });

  sink({
    category: [],
    level: "info",
    message: ["Message without category"],
    properties: {},
    rawMessage: "Message without category",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(buffer.logs[0].message, "Message without category");
});

test("getWinstonSink(): custom value formatter", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger, {
    valueFormatter: (value) => `CUSTOM:${JSON.stringify(value)}`,
  });

  sink({
    category: [],
    level: "info",
    message: ["User: ", { name: "John", age: 30 }, ""],
    properties: { user: { name: "John", age: 30 } },
    rawMessage: "User: {user}",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(
    buffer.logs[0].message,
    'User: CUSTOM:{"name":"John","age":30}',
  );
});

test("getWinstonSink(): message interpolation", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger);

  sink({
    category: [],
    level: "info",
    message: ["Hello ", "world", ", count: ", 42, "!"],
    properties: { name: "world", count: 42 },
    rawMessage: "Hello {name}, count: {count}!",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(buffer.logs[0].message, "Hello 'world', count: 42!");
});

test("getWinstonSink(): properties are passed to winston", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger);

  const properties = {
    userId: 123,
    requestId: "abc-def-ghi",
    metadata: { version: "1.0.0" },
  };

  sink({
    category: [],
    level: "info",
    message: ["User action performed"],
    properties,
    rawMessage: "User action performed",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(buffer.logs[0].userId, 123);
  assert.strictEqual(buffer.logs[0].requestId, "abc-def-ghi");
  assert.deepStrictEqual(buffer.logs[0].metadata, { version: "1.0.0" });
});

test("getWinstonSink(): single category", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger, {
    category: true,
  });

  sink({
    category: ["app"],
    level: "info",
    message: ["Single category message"],
    properties: {},
    rawMessage: "Single category message",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(buffer.logs[0].message, "app: Single category message");
});

test("getWinstonSink(): complex category with custom options", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger, {
    category: {
      separator: "/",
      position: "end",
      decorator: "[]",
    },
  });

  sink({
    category: ["myapp", "api", "auth", "login"],
    level: "info",
    message: ["User logged in successfully"],
    properties: {},
    rawMessage: "User logged in successfully",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(
    buffer.logs[0].message,
    "User logged in successfully [myapp/api/auth/login]",
  );
});

test("getWinstonSink(): messages containing format tokens", () => {
  for (const format of [winston.format.json(), winston.format.splat()]) {
    const buffer = new BufferTransport({});
    const logger = winston.createLogger({ format, transports: [buffer] });
    const sink = getWinstonSink(logger);

    for (
      const message of [
        "Progress %d%%",
        "100%%",
        "GET https://example.com/%c3%a9",
      ]
    ) {
      buffer.logs.length = 0; // Clear buffer
      const properties = { requestId: "r1", level: "custom", splat: ["x"] };
      sink({
        category: [],
        level: "info",
        message: [message],
        properties,
        rawMessage: message,
        timestamp: Date.now(),
      });
      assert.strictEqual(buffer.logs.length, 1);
      assert.strictEqual(buffer.logs[0].level, "info");
      assert.strictEqual(buffer.logs[0].message, message);
      assert.strictEqual(buffer.logs[0].requestId, "r1");
      assert.deepStrictEqual(buffer.logs[0].splat, ["x"]);
      // The record's properties are shared with other sinks:
      assert.deepStrictEqual(properties, {
        requestId: "r1",
        level: "custom",
        splat: ["x"],
      });
    }
  }
});

test("getWinstonSink(): format tokens in interpolated values", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger, { valueFormatter: String });

  sink({
    category: [],
    level: "info",
    message: ["GET ", "/%c3%a9", ""],
    properties: { path: "/%c3%a9" },
    rawMessage: "GET {path}",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(buffer.logs[0].message, "GET /%c3%a9");
  assert.strictEqual(buffer.logs[0].path, "/%c3%a9");
});

test("getWinstonSink(): message property is kept separately", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger);

  for (const message of ["Download failed", "Download failed at 50%d", ""]) {
    buffer.logs.length = 0; // Clear buffer
    const properties = { message: "upstream timeout", requestId: "r3" };
    sink({
      category: [],
      level: "info",
      message: [message],
      properties,
      rawMessage: message,
      timestamp: Date.now(),
    });
    assert.strictEqual(buffer.logs.length, 1);
    assert.strictEqual(buffer.logs[0].message, message);
    assert.strictEqual(buffer.logs[0]._message, "upstream timeout");
    assert.strictEqual(buffer.logs[0].requestId, "r3");
    assert.deepStrictEqual(properties, {
      message: "upstream timeout",
      requestId: "r3",
    });
  }
});

test("getWinstonSink(): message property does not replace _message", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    transports: [buffer],
  });
  const sink = getWinstonSink(logger);

  sink({
    category: [],
    level: "info",
    message: ["Download failed"],
    properties: { message: "upstream timeout", _message: "original" },
    rawMessage: "Download failed",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(buffer.logs[0].message, "Download failed");
  assert.strictEqual(buffer.logs[0]._message, "original");
  assert.strictEqual(buffer.logs[0].__message, "upstream timeout");
});

test("getWinstonSink(): properties take precedence over defaultMeta", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    defaultMeta: { service: "default", region: "eu" },
    transports: [buffer],
  });
  const sink = getWinstonSink(logger);

  // The percent signs below are not format tokens:
  for (const message of ["Started", "50% complete", "GET /%a9"]) {
    buffer.logs.length = 0; // Clear buffer
    sink({
      category: [],
      level: "info",
      message: [message],
      properties: { service: "api" },
      rawMessage: message,
      timestamp: Date.now(),
    });
    assert.strictEqual(buffer.logs.length, 1);
    assert.strictEqual(buffer.logs[0].message, message);
    assert.strictEqual(buffer.logs[0].service, "api");
    assert.strictEqual(buffer.logs[0].region, "eu");
  }
});

test("getWinstonSink(): defaultMeta with format tokens", () => {
  const buffer = new BufferTransport({});
  const logger = winston.createLogger({
    defaultMeta: { service: "default" },
    transports: [buffer],
  });
  const sink = getWinstonSink(logger);

  sink({
    category: [],
    level: "info",
    message: ["Progress %d%%"],
    properties: { service: "api", requestId: "r1" },
    rawMessage: "Progress %d%%",
    timestamp: Date.now(),
  });
  assert.strictEqual(buffer.logs.length, 1);
  assert.strictEqual(buffer.logs[0].requestId, "r1");
  // Winston lets defaultMeta override the fields of a single object:
  assert.strictEqual(buffer.logs[0].service, "default");
});

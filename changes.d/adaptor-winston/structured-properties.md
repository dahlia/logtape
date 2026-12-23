---
links:
  '#289': https://github.com/dahlia/logtape/issues/289
---
 -  Fixed a bug where `getWinstonSink()` dropped structured properties when
    the log message contained winston format tokens such as `%d` or `%%`.
    It also no longer appends the value of a `message` property to the log
    message, but forwards it as `_message` instead.  [[#289]]

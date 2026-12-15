# Nested JSON to dotted CSV

Run `node main.ts` on Node.js 22.18 or later. It uses only the built-in
modules `node:fs` and `node:v8`. It reads the sole `/input/<id>.in` file
and writes `/output/<id>.out`. Local runs may set `MAKEFUN_INPUT_DIR`
and `MAKEFUN_OUTPUT_DIR` to existing directories.

The TypeScript entry loads a CommonJS module. For inputs up to 4 KiB,
`JSON.parse` and one map per row keep setup small. The entire table fits
in one write. Larger inputs use a byte scanner that relies on the task's
guarantees of valid UTF-8 JSON, canonical numbers and canonical array tokens.
It decodes keys in memory and checks the entire key on a path cache hit.
Arrays retain their JSON escapes and discard whitespace between tokens.

Both paths merge equivalent dotted names and sort the unquoted names in
UTF-16 order. The scanner stores only nonempty values in column lists and
places them into comma-filled blocks of rows. The output is UTF-8 CSV
with LF endings, including the final LF.

For short scans, the program requests `--no-opt` from V8 in this process.
When estimating work from the frequency of ASCII escapes, it stops sampling
as soon as the remaining bytes can no longer affect the decision.

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/BAILEXIANJUN/json-flattener-makefun/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/BAILEXIANJUN/json-flattener-makefun/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

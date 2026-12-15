# Nested JSON to dotted CSV

Run `node main.ts` on Node.js 22.18 or later. The only dependencies are the
built-in modules `node:fs` and `node:v8`. It reads the sole `<id>.in` file under `/input` and writes
`/output/<id>.out`. Local runs may set `MAKEFUN_INPUT_DIR` and
`MAKEFUN_OUTPUT_DIR` to existing directories.

The TypeScript entry loads a CommonJS byte scanner. It relies on the task's
guarantees of valid UTF-8 JSON, canonical numbers and canonical array tokens.
It decodes keys in the in-memory input buffer. Path lookups use the length
and up to three trailing bytes, then check the rest of the key. Full dotted
names merge equivalent paths across rows. Arrays retain their JSON escapes.

Only nonempty values need storage in the column lists. The writer sorts
the unquoted names in UTF-16 order and places each value into a block of
comma-filled rows. It writes UTF-8 CSV with LF endings, including the final LF.

For short scans the program uses the built-in `node:v8` module to request
`--no-opt` in this process. The one-shot workload can finish before the
highest compilation tier pays for itself. All inputs use the same parser.
[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/BAILEXIANJUN/json-flattener-makefun/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/BAILEXIANJUN/json-flattener-makefun/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

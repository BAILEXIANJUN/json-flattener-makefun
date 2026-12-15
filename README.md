# Nested JSON to dotted CSV

Run `node main.ts` with Node.js 22.18 or later. The program reads the sole
`<id>.in` file in `/input` and writes `/output/<id>.out`. For local runs,
`MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` can point to existing directories.
Only the built-in file system module is used.

The scanner assumes the competition's valid UTF-8 JSON format. It decodes
keys and string values, copies canonical numbers, and removes whitespace
between array tokens while preserving the strings inside. A path tree
caches decoded keys. A map of full dotted names merges equivalent paths.

Each column tracks just its nonempty cells. After sorting the original
names in JavaScript's UTF-16 order, the writer fills row buffers with commas
and inserts values at offsets computed from their column and preceding
value lengths. It writes the header and rows with LF endings, in batches
to limit memory use on wide tables.

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/BAILEXIANJUN/json-flattener-makefun/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/BAILEXIANJUN/json-flattener-makefun/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

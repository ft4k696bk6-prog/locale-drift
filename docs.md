# Reference

## Input

Source and target are JSON objects with nested groups and string leaves. Use unique keys. Standard JSON parsing keeps the last duplicate key. Arrays, nulls, numbers, empty nested groups and trees deeper than 100 levels are rejected. An empty target reports all keys missing. Source strings must contain non-whitespace characters.

Paths follow JSON Pointer escaping. A literal slash becomes `~1` and a tilde becomes `~0`. Dots remain literal. A baseline maps these paths to lowercase SHA-256 digests of the exact UTF-8 source strings. Whitespace changes trigger review. The tool does not normalize Unicode.

## Diagnostics

| Code | Review action |
| --- | --- |
| missing | Add the target key. |
| empty | Replace a blank string. |
| extra | Check for a removed or renamed key. |
| placeholders | Restore missing variable occurrences or syntax. |
| unreviewed | Review a translated key absent from the baseline. |
| stale | Compare the new source with the existing translation. |

The checker recognizes `{name}`, `{{ name }}` and `%(name)s`. Names use ASCII letters, digits, underscores, dots or hyphens. Order may change. Syntax and repetition must match. It does not parse ICU plurals, escaped braces or HTML, and cannot assess translation quality. Use a message-format parser for those catalogs.

## CI contract

Run from the checkout root with Node.js 20+. For example, put the following command in an existing build step.

```sh
node bin/locale-drift.js check example/source.json example/fr.json --baseline example/baseline.json
```

| Status | Output |
| --- | --- |
| 0 | JSON array with no findings, or a snapshot object |
| 1 | JSON array with findings on stdout |
| 2 | Invalid input or arguments, with an error on stderr |

Call `check(source, target, { baseline })` for the same array in memory. Omit the options for coverage and placeholder checks alone. `snapshot(source)` returns a new baseline. Invalid input throws. No files are modified by the library.

Findings include paths. Keep personal information out of key names and review logs before sharing them. Baselines are change detectors, not a way to conceal text.

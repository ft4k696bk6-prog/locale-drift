# locale-drift

**A translation can be present and still be out of date.** This Node.js CLI checks nested JSON catalogs against the source text a translator last approved. It runs offline with zero runtime dependencies.

A key called `trial.duration` used to say “14 days”. The English text now says “7 days”. Every locale still has the key, so a key-count check passes. A saved source fingerprint lets this check flag the string for review.

## Try it in a minute

Use Node.js 20 or later. Clone the repository and run directly, without installing packages.

```sh
git clone https://github.com/ft4k696bk6-prog/locale-drift.git
cd locale-drift
npm test
npm run demo
node bin/locale-drift.js check example/source.json example/broken.json
```

The demo prints `[]`. The last command deliberately exits with status 1 and reports four issues.

```json
[
  { "path": "/cart/label", "code": "placeholders" },
  { "path": "/cart/total", "code": "empty" },
  { "path": "/help", "code": "missing" },
  { "path": "/old", "code": "extra" }
]
```

## Catch changes after review

1. After reviewing a locale, capture the **source** at that point. Commit a separate baseline per locale.
2. In CI, compare the current catalogs to that saved baseline.
3. When findings appear, review each changed string. Regenerate the baseline only after the entire locale is approved. Regenerating it automatically before the check defeats the test.

```sh
node bin/locale-drift.js snapshot example/source.json > reviewed-fr.json
node bin/locale-drift.js check example/source.json example/fr.json --baseline reviewed-fr.json
```

Change `Get support` in the source to `Contact support` and repeat the second command. It reports `stale` at `/help`. A stale result requests review even when the translation is already correct.

## Use from JavaScript

```js
import { check, snapshot } from './index.js';

const baseline = snapshot({ trial: { duration: '14 days' } });
const issues = check(
  { trial: { duration: '7 days' } },
  { trial: { duration: '14 jours' } },
  { baseline }
);
// [{ path: '/trial/duration', code: 'stale' }]
```

[Input format, diagnostics and CI](docs.md) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

The idea grew out of translation checks for my bilingual portfolio. This implementation works with ordinary JSON and includes synthetic examples.

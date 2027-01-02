# Hegemony Automa development

`dist/` is the editable source for the current browser app. `docs/` is the GitHub Pages copy generated from `dist/`.

For every code change:

1. Edit files in `dist/` and add or update tests in `tests/`.
2. Run `npm test`.
3. Run `npm run sync-docs`.
4. Run `npm run check-docs` and confirm that `docs/` matches `dist/`.
5. Commit both the source changes and their generated `docs/` copies.

Do not edit `docs/` directly. Do not remove rule-source notes or silently resolve ambiguous rules. Keep unsupported or unverified behavior explicit in the UI. The solo game supports two-player games with a human Working Class or Capitalist player, and three-player games with a human Working Class, Middle Class, or Capitalist player and two independent automata. Human action, voting, and mandatory food-purchase decisions remain explicit.

The app has no runtime package dependencies. `npm start` serves `dist/` at `http://127.0.0.1:4173`. The main automated suite is `npm test`; browser scripts in `tests/*-browser.cjs` require Playwright as their first command-line argument and are optional unless the task changes UI behavior.


## Shared game operations

Identical player operations must use one interaction component and one source of validation. Share candidate selection, draft preview, payment, confirmation, cancellation and keyboard behavior across classes and across basic/card entry points. Express class-specific accounts and card-specific limits, discounts, restrictions or follow-up steps as explicit parameters. Do not copy an operation into another class UI or add another solo dialog for it. Preserve saved event formats and explicit human decisions. When changing a shared operation, test more than one class/entry point, including cancel without mutation, exact costs, one-card consumption and undo/reload.

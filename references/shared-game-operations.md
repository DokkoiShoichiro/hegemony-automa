# Shared player operations

Solo play uses operation components, not separate class screens for the same action.

- `ActionWorkspace` owns entry, interaction locks, cancellation and Escape. Rendering a new state releases the previous operation. Starting an operation clears the hand tooltip.
- `Tabletop.inspect` is the card/basic action dialog for all three human classes. `Tabletop.build` handles market choice, class/skill selection, worker slots, wage and model preview. Middle mandatory owners and optional employees, grants, supply recruitment, storage, discounts and multi-company Capitalist cards are parameters of that builder.
- `TablePolitics.propose` uses the engine's `proposePolitical` for basic and card proposals. Normal proposals spend a marker; immediate proposals spend influence and do not require a marker. Pending policies and adjacent targets use the same validation.
- `PlayerActionUi.purchase` renders suppliers, resources, quantity limits and totals for basic and optional card purchases. Card parameters describe allowed sources/resources, population multiplier, number of sources and tariff exemptions. The complete card preview remains responsible for grant-before-purchase effects and card consumption.
- `WorkerAssignmentUi` handles basic and card assignment, with explicit limits, worker references, reassignment permissions, employee destinations and optional placement. The card model remains responsible for effects before and after placement. Deregulation permits employed sources and union placement when the labor policy permits them.
- `TableExports` handles Middle basic and export cards, including saved/reopened reveals. `TableExports.offerHtml` is also used by compound Capitalist export effects in `TableTrade`. Storage and model mutation use `GameOperations.ship` / `exportCounts`; Capitalist FTZ priority and Middle transaction VP remain explicit.
- `TablePlay.pricePicker` is shared by free price changes and the policy-change reaction. The reaction uses `policyPriceAdjust` and consumes no free action.
- `GameOperations.pay` takes an ordered list of accounts and an explicit borrowing policy. It mutates only a caller-owned draft. Class models retain their rules about when borrowing is permitted.

## Compatibility

Existing event names, saved pending-card steps and manual assistant entry points remain supported. Capitalist build card plans optionally include `workerOwner: 'Middle'`; omitted values continue to mean Working. No save migration is required. Preparation, mandatory food choices, strikes, demonstrations and other distinct actions keep their own game rules.

## Verification

Run `npm test`, then browser scripts with the installed Playwright module as the first argument. `common-operation-model.test.cjs` covers three-class proposal legality/costs, Middle workforces, payment ordering/borrowing and export limits/VP. `common-actions-browser.cjs` covers the shared dialog at 320–1280px, immediate proposals without markers, cancel without mutation, basic/card establishment, exports and saved reveal, card assignment, card purchase and policy price reactions. Existing tabletop build/export/card-effect, shared-turn-controls and three-player layout tests guard prior interactions.

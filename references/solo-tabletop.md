# 資本家ソロの卓上操作

対象は2人戦・資本家プレイヤー対労働者オートマ、基本セットの資本家28種類。他の参加構成と旧保存は補助モードを維持する。

## 通常のプレイ

手札を選んでカードを拡大し、固有効果か7つの基本行動を選ぶ。カードを卓にドラッグした段階では検討画面を開くだけで、実行内容を自動で決めない。基本行動は企業・商取引・輸出・法案・売却・ロビー・政治的圧力のアイコンで選ぶ。

- 設立、追加シフト、工業化、事業拡大、投資機会：既存の企業タイルと労働者の仮配置を使う。
- 雇用対策、海外人材、競争力のある賃金、技術進歩、出口戦略：企業を盤面で選び、必要に応じて労働者・機械化枚数・移動元の公共企業を選ぶ。
- 国家への商品販売：数量を商品の駒で選び、在庫・上限・受取額を既存ルールで検証する。
- 政治キャンペーン、私有島、オフショア、保護主義、事業助成：選んだカードについて実際の資金・VP・投票駒の変化を確認して実行する。
- 法案系カード：政策トラックと既存の投票の駒を使う。フェイクニュースは公開済み6個からサプライへ戻す駒を選ぶ。利益団体は確定時にのみ抽選する。
- グローバル・ブランディング、世界的食料危機：印刷された輸出取引と追加販売数を商品の駒で選ぶ。
- 海外パートナー：仕入れ・保管・輸出を一つの未確定な計画として作り、最後の確定で行動カード1枚を消費する。途中の「販売へ」では盤面を変えない。
- 海外市場の知見：実際に公開した2枚を保存した後、現在のカードを含む3枚から使用するカードを選んで販売する。再読込でも公開を繰り返さない。

フリー行動は、価格駒の一括変更、企業の賃金駒の一括変更、ボーナス、倉庫タイル、貸付金の返済。既存の1手番の使用制限・任意費用で借入できない条件を維持する。フリー行動は行動カードを消費しない。

## 途中状態と表示

実行候補は既存の reducer で検証する。仮置き中は手札・盤面・資金・山札を変えない。抽選を伴う効果の検討画面では実行候補を試行しない。公開したカード・投票駒は、実際の公開イベントの保存内容を使う。必須の継続選択がある場合、通常の手番終了へ抜けない。

自分の行動と直近のオートマの行動・生産決算を、短い結果と資源の差分で卓に表示する。詳細な履歴は保持する。表示設定はゲーム保存と別に端末へ保存し、駒の動きは標準・控えめ・即時、オートマの結果表示はON/OFFを選べる。表示設定を変えても抽選・ルール進行・保存履歴を変えず、演出待ちを挟まない。OSの動きを抑える設定を優先する。

記録を直接編集するフォームは補正欄へ折りたたむ。投票袋・失業者・個人ボードには、編集欄より先に所持数を出す。従来の補助モードの入力・出典メモは削除しない。

## ゲーム画面の配置

ソロ画面は `table-stage.js` と `table-stage.css` が構成する。中央の盤面、固定した手札、資源と手番操作、確定・戻すボタンを画面内へ配置する。PCは盤面の対象と操作領域を並べ、900px未満では対象を選んだ後に操作領域へ表示を寄せる。必要なスクロールは各領域の中で行う。

手札・盤面・操作ボタンは元のDOMを移し、再描画前に元へ戻す。配置計画やイベントハンドラを複製しない。設立の操作領域が描き直された場合や、投票ボタンの使用影響力が更新された場合も、最新のボタンを固定領域へ移す。画面サイズ変更ではゲームの状態や未確定の計画を変更しない。

ゲームメニューから盤面の詳細、履歴、表示設定、JSONの保存・読込、新規ゲーム、記録補正を開く。通常の画面から出典や既存の補助モードを削除しない。エラーと自動進行の停止理由はゲーム画面でも表示する。

確定前後の状態から労働者・企業・政策・倉庫・収入の変化を表示し、商品の移動には実際に変化した数量の代表駒を最大4個使う。演出用にルールを再実行せず、抽選もしない。直前に表示した状態からの確定操作だけを対象とし、再読込・取り消しでは演出を繰り返さない。

## 判断に使う公開情報

企業・政策・個人ボード・価格・公共市場・投票袋・得点・決算見通しは [公開情報の実装メモ](solo-information.md) を参照する。参照操作は仮置きや手札を消費せず、実行操作から独立している。

## 分割保管のルール

[商取引の実装メモ](table-deals.md)の出典に従う。カードの商品を通常倉庫と自由貿易区へ個別に置ける。一部でも通常倉庫へ置くなら、カードに記された現在の政策の関税を全額払う。倉庫ごとに容量と廃棄を計算し、他方へ勝手に振り替えない。海外パートナーも同じ保管処理を使い、仕入れと廃棄の後に輸出する。

## 検証

- `tests/solo-stage-browser.cjs`：320/390/768/900/1280/1440pxの固定領域、720px高のPCでの手札ドラッグ、スマートフォンの対象選択、設立中のサイズ変更、投票の固定ボタン更新、メニュー・通知・設定、演出の再演抑制、保存・再開・取り消し、最終結果、補助モードへの復帰。
- `tests/solo-tabletop-browser.cjs`：28種類の導線、残っていた効果別の実操作、基本・フリー行動、継続選択、抽選の確定時点、保存・再開・取り消し、分割保管、320/390/768/1280px。
- `tests/solo-split-storage.test.cjs`：分割数量、関税の全額適用、保管先別の容量・廃棄、原子性、保存記録、海外パートナーの単一カード消費と支払い順。
- `tests/solo-flow-browser.cjs`：新規ゲームから25手番・5ラウンドの最終得点まで、複数種類の基本行動とフリー行動を使い、投票・保存・再開・取り消しを確認。
- `tests/solo-workspace-browser.cjs`：手札の拡大・返却、効果・基本・フリー行動、カードのドラッグ、表示設定の保存、補正欄の折りたたみ、PCとスマートフォン、旧モードへの復帰。
- 既存の企業設立・企業カード・商取引・輸出・政治のルールテストとブラウザ検証を併用する。

全戦略・全盤面状態・他の参加構成を網羅した検証ではない。C&Cの未収録カードを追加したり、未確認の効果解釈を補完した変更でもない。

## Phone board space

The shared `reference` disclosure in `TableStage` groups the treasury/public stock, export card and business deals. On phones it starts collapsed; its preference is stored alongside the existing log/hand preferences, outside the game save and undo history. Older preferences without this key use the collapsed default. Desktop always shows these references. Only the collapsed strip sticks to the board; expanded cards scroll with it. Live deal selection moves into the transaction workspace independently of disclosure state.

Phone hand height adapts to the viewport. The mobile header retains only the latest log entry, with all entries available in history; desktop retains three recent entries. Duplicate board score cards are hidden on phones because the same information is already accessible above the board. Short landscape screens put resources, public information, log, hand and turn controls in a side column so the board retains the viewport height. `mobile-board-space-browser.cjs` checks all five solo roles, portrait and landscape space budgets, keyboard disclosure, saved preferences, desktop resizing and draft/save preservation.

## Touch action cards

`ActionCardFace.bindPreview` owns the gesture for every solo class. A native touch click opens a read-only popout and suppresses label/radio activation. Two taps on the same original or enlarged card, within 400 ms and 32 CSS pixels, invoke the existing selection path once; this opens the card/basic-action workspace and never executes a card effect by itself. Tapping a different card changes the preview. Outside taps, the close button, Escape, hand scrolling and resize dismiss it; scrolling the enlarged text resets the tap sequence. Pointer exit does not dismiss a touch popout. Mouse hover/click and keyboard activation retain their existing behavior, and touch-action preserves panning/pinch zoom while preventing double-tap zoom.

`touch-hand-cards-browser.cjs` uses native emulated touchscreen events for all five solo roles, including read-only inspection, switching/dismissing, original/popout confirmation, one-card commit, disabled cards, undo/reload, short portrait/landscape, hand swiping and keyboard input.

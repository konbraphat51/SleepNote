# SleepNote — アーキテクチャ

## コンポーネントツリー

```
App.vue
├── DiaryToolbar.vue   — 月移動・塗りツール・アイコン・JSON/PDF/PNG・言語切り替え
├── MonthGrid.vue      — 月ボード（時刻ヘッダー + 日行）。ドラッグ塗りとツールチップを処理
│   └── DayRow.vue     — 1日分: 日付ラベル + 睡眠時間合計(HH:MM) + 48スロットのセル
│       └── SlotCell.vue — 30分1スロット: 塗りパターン + 任意のアイコン + 現在時刻のオーバーレイ
├── DayFocus.vue       — 1日表示: 48スロットを時刻付きの縦長リストで表示（日表示では MonthGrid の代わりに表示）
└── DiaryLegend.vue    — 塗りパターンとアイコンの凡例
```

## データモデル

日誌全体は1つのJSONドキュメントで、Cookieへの保存とファイル書き出しの両方に使われます。

```json
{
  "version": 1,
  "customLabels": { "custom1": "カフェイン" },
  "months": {
    "2026-11": {
      "slots": { "5": "..SSSSAAD...SSSS..." },
      "icons": [ { "day": 5, "slot": 8, "type": "medication" } ],
      "notes": { "5": "15時にカフェイン" },
      "moods": { "5-8": 7 }
    }
  }
}
```

- `version` — スキーマのバージョン（現在 `1`）。
- `customLabels` — カスタム塗り3種（`custom1`〜`custom3`）のユーザー定義名。キーが無ければローカライズ済みの既定名を使う（任意。古いデータには存在しない）。
- `moods` — `"日-スロット"`（例: `"5-8"`）をキーとし、値はそのスロットに書き込んだ1〜10の整数の気分スコア。塗りの上に重ねて表示されます（任意。古いデータには存在しない）。
- `months` — `"YYYY-MM"`（`TimeUtil.formatMonthKey` が生成）をキーとする。
- `slots` — 日番号の文字列をキーとし、値は48文字の行（30分スロットごとに1文字）。
- `icons` — `{ day, slot, type }` の配列。`type` は `medication`、`meal`、または `coffee`。
- `notes` — 日番号の文字列をキーとし、値は1行の備考テキスト（任意。古いデータには存在しない）。

スロット文字（`DiaryConstants`）:

| 文字 | 状態       | 種別             |
| ---- | ---------- | ---------------- |
| `.`  | 空         | —                |
| `S`  | 睡眠       | 固定の塗り       |
| `A`  | 在床覚醒   | 固定の塗り       |
| `D`  | 活動中眠気 | 固定の塗り       |
| `F`  | 記録忘れ   | 固定の塗り       |
| `1`  | カスタム1  | ユーザー定義の塗り |
| `2`  | カスタム2  | ユーザー定義の塗り |
| `3`  | カスタム3  | ユーザー定義の塗り |

## 状態管理

`Composables/DiaryStore.js` は `useDiaryStore()` をエクスポートし、モジュールレベルの `reactive` シングルトンを返します。これを呼ぶすべてのコンポーネントが同じ `state` オブジェクトを共有するため、props/イベントや状態管理ライブラリなしで全ビューが同期します。

`state` が保持するもの:

- `viewYear` / `viewMonth` — 表示中の月（`viewMonth` は0始まり）。
- `language` — `en` または `ja`。
- `activeTool` — `{ kind, value }`。`kind` は `state`（睡眠 / 在床覚醒 / 活動中眠気 / 記録忘れ / ユーザー定義の塗り3種。消しゴムは Empty に対応し、アイコンと気分の数値も消去）または `icon`（服薬 / 食事 / コーヒー）。
- `diary` — 上記のドキュメント。
- `notice` — 一時的なステータスメッセージ。

永続化: すべての変更は `saveDiary()` を呼び、即座に `JSON.stringify(state.diary)` を `CookieUtil.writeChunkedCookie` で書き込みます。1つのCookieは約4KBまでで、超過分はブラウザに黙って破棄されるため、値を `sleepnote_diary_0`、`sleepnote_diary_1`、… に分割し、分割数を `sleepnote_diary_n` に保存します。書き込み後に読み戻して検証し、失敗時は `state.saveFailed` で警告を表示します。また `state.storageUsage`（使用チャンク数 ÷ 上限100）が80%に達すると、上限接近の警告を表示します。保存が上限を超えるか拒否された場合、`saveDiary()` は `window.confirm` で最も古い月（最後の1か月は対象外）の削除を確認して再保存します。拒否すると、容量に収まるまで確認ダイアログは再表示されません。起動時は `loadDiary()` が分割Cookieを結合してパースし（旧形式の単一 `sleepnote_diary` Cookieもフォールバックで読み込み）、エラー時は空の日誌にフォールバックします。古いドキュメントや読み込んだファイルは `normalizeDiary()` が `customLabels` などの不足フィールドを補完します。言語は `sleepnote_language` に即時保存されます。

## 操作フロー

- **ドラッグ塗り** — `MonthGrid` はボード上の `pointerdown` / `pointermove` / `pointerup` / `pointerleave` を監視します。セル（`[data-slot]`）上での左ボタン `pointerdown` はアクティブなツールを適用し、状態ツールなら開始スロット（`lastIndex`、日優先の通し番号）を記録して `painting = true` に設定します。`painting` 中は `pointermove` で、直前に塗ったスロットからポインタ下のセルまでの全スロットにツールを適用します。素早い移動や他の行へのぶれがあっても歯抜けにならず、日をまたいで次の行まで塗り続けられます。塗り始めた行にポインタが戻ると、他の行に塗った分は `captureSlot` のスナップショットから `restoreSlot` で元に戻るので、誤って別の行へはみ出してもドラッグで戻れば取り消せます。アイコンツールは単発クリックで適用されます（ドラッグなし）。
- **右クリックで消去** — スロットを右クリック（`contextmenu`）すると `DiaryStore.clearSlot` を呼びます。消しゴムツールと同じ動作で、そのスロットの塗り・アイコン・気分の数値をすべて消去します。ボード上ではブラウザ標準のコンテキストメニューを抑止します。
- **アイコンのトグル** — アイコンツール選択中にスロットをクリックすると `toggleIconAt` が呼ばれ、無ければ追加、あれば削除します。
- **睡眠時間の合計** — 各 `DayRow` は自分の日の `S`（睡眠）スロット数を数え、日付ラベルの次の列に `HH:MM` で表示します。ストアから毎回計算されるため、塗り操作・元に戻す/やり直しに即時追従します。カウントするのは固定の睡眠塗りのみで、在床覚醒・活動中眠気・記録忘れ・カスタム塗りは含みません。
- **気分スコア** — ツールバーの「気分」ツールには数値入力欄があり、数値を入力するとツールが選択され、スロットをクリックするとその数値が書き込まれます（`DiaryStore.setMoodAt`）。数値はスロット内に表示されます。アイコンと同様に1クリックで適用され（ドラッグ不可）、同じ数値のスロットをもう一度クリックすると消去されます。`MoodUtil.parseMood` が入力を正規化します（数字のみ、`0` は `10` に、10を超える値は最後に入力した1桁を採用）。書き込む数値（`state.moodScore`）はUI専用の状態です。
- **現在時刻のハイライト** — `Composables/CurrentTime.js` の `useCurrentTime()` は30秒ごとに更新される共有の `ref` を返します。`DayRow` と `DayFocus` は `getSlotIndexAt()` で現在時刻のスロットを求め、今日の行・日では該当する `SlotCell` に `current` を渡して半透明の黄色オーバーレイ（`.slot-cell__now`）を描画します。オーバーレイは専用要素のため、塗りパターンの `::before`（記録忘れの「？」）とは競合しません。
- **ホバーのクロスヘア** — `pointermove` で `MonthGrid` は `document.elementFromPoint` によりホバー中のセルを特定し、`11/5 (水) 04:00` のようなツールチップを表示します。さらに、ホバー中のセルの行と列を薄くハイライトします（該当日の行と該当スロットの列のセルに `slot-cell--highlight` オーバーレイを付与）。
- **元に戻す / やり直す** — ストアはスナップショット履歴（`past` / `future` スタック）を保持し、500ms以内の連続した変更（ドラッグ）は1つのUndoステップにまとめます。ツールバーのボタンと Ctrl+Z / Ctrl+Shift+Z で操作します。

## スマホとタッチ操作

- **レイアウト** — 640px未満では見出し・合計・備考の列が縮み、スロットは高さ22pxになり、盤面は横スクロールします。日付・睡眠時間・備考の列はスクロール中も左右に固定されます。
- **タッチは既定でスクロール** — `.diary-board` は `touch-action: pan-x pan-y` を使います。ブラウザがスクロールに入らなかったタッチだけをタップとみなします。`MonthGrid` は `pointerup` で塗りを適用し、`pointercancel` で保留中のタップを破棄するため、スワイプでは塗られません。現在の塗りと同じ塗りのスロットをタップすると消えます（`DiaryStore.tapActiveTool`）。そのため2回タップすると塗りがトグルで消えます。
- **ドラッグ塗りの切り替え** — `state.touchDragPaint`（UIのみ、保存しない）はタッチ端末（`pointer: coarse`）でのみ表示します。ONのときは盤面が `touch-action: none` になり、指のドラッグでマウスと同じように塗れます。OFFのときは盤面をスクロールできます。
- **入力時のズーム防止** — スマホでは備考欄を16pxにし、フォーカス時にiOSがズームしないようにしています。
- **月表示 / 日表示** — `state.viewMode`（`month` または `day`、UIのみ）で `MonthGrid` か `DayFocus` を選びます。日表示で表示する日は `state.focusDay` です。月表示で日付ラベルを押すと `openDayView(day)` が呼ばれ、前の日・次の日ボタンは `shiftFocusDay(±1)` を呼びます。月をまたいでも移動できます。
- **操作の共通化** — `Composables/PaintGesture.js`（`usePaintGesture`）に、タップ・ドラッグ・右クリックの処理をまとめています。`MonthGrid` と `DayFocus` が同じものを使うため、どちらの表示でも塗りの動きは同じです。

## カラーテーマ

色はすべて `src/assets/main.css` のCSSカスタムプロパティに集約しています。`:root` にライト配色と塗りの色を定義し、`@media screen and (prefers-color-scheme: dark)` のブロックでOSの設定に応じて上書きします。上書きは `screen` のみなので、印刷時は常にライト配色になります。コンポーネントは `var(--color-*)` と `var(--fill-*)` を参照し、色を直接書きません。

## PDF / 印刷

PDFはライブラリではなくブラウザの印刷ダイアログ（PDFに保存）で生成します。`DiaryToolbar` が `window.print()` を呼び出します。`src/assets/main.css` の `@media print` ブロックは `@page { size: A4 landscape; margin: 10mm }` を定義し、`.no-print` 要素（ヘッダー・ツールバー・警告）を非表示にし、月ボードにコンパクトな凡例を添えて1ページ（A4）に収まるようグリッドの枠線とオーバーフローを整えます。`print-color-adjust: exact` で背景の塗りを強制し、7つのパターン（塗りつぶし / 斜線ハッチ / ドット / 「？」マークに加え、カスタム塗りの横線 / 縦縞 / チェッカー）はモノクロ印刷でも区別できるよう設計されています。現在時刻のハイライトと凡例の項目は印刷時に非表示です。

## PNG書き出し

`DiaryToolbar` が `src/Utils/PngExport.js` の `exportPng()` を呼び出し、`html-to-image` で `#capture-area`（`App.vue` でラップした月ボード／日表示と凡例）を2倍解像度で描画します。描画中は `<html>` に `is-capturing` クラスを付け、`main.css` がダークパレットを無効化し、月ボードを1400px固定にし、スクロール・sticky列・ホバー強調と、現在時刻のハイライト（凡例の項目を含む）を外します。描画後にクラスは削除されます。

## クラス図

```mermaid
classDiagram
    class App {
        +state
        +t(key)
    }
    class DiaryToolbar {
        +changeMonth(delta)
        +goToToday()
        +setActiveTool(kind, value)
        +setLanguage(lang)
        +exportJson()
        +importJson(text)
        +print()
    }
    class MonthGrid {
        +days
        +slotIndices
        +painting
        +tooltip
        +onPointerDown(e)
        +onPointerMove(e)
    }
    class DayRow {
        +day
        +isToday
        +currentSlotIndex
    }
    class SlotCell {
        +day
        +slot
        +state
        +icons
        +current
    }
    class DiaryLegend {
        +t(key)
    }
    class DiaryStore {
        +state
        +applyActiveTool(y, m, d, s)
        +setSlotState(y, m, d, s, slotState)
        +getCustomLabel(stateKey)
        +setCustomLabel(stateKey, text)
        +toggleIconAt(y, m, d, s, type)
        +exportJson()
        +importJson(text)
        +undo()
        +redo()
    }
    class CookieUtil {
        +readCookie(name)
        +writeCookie(name, value)
        +readChunkedCookie(name)
        +writeChunkedCookie(name, value)
    }
    class TimeUtil {
        +formatMonthKey(y, m)
        +formatSlotTime(s)
        +getDaysInMonth(y, m)
    }

    App --> DiaryToolbar
    App --> MonthGrid
    App --> DiaryLegend
    MonthGrid --> DayRow
    DayRow --> SlotCell
    MonthGrid --> DiaryStore
    DayRow --> DiaryStore
    DiaryToolbar --> DiaryStore
    DiaryStore --> CookieUtil
    DiaryStore --> TimeUtil
```

## ドラッグ塗りのシーケンス

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant M as MonthGrid
    participant S as DiaryStore
    participant C as CookieUtil

    U->>M: [data-slot] 上で pointerdown
    M->>M: cellAt(x, y) → { day, slot }
    M->>M: painting = true; lastIndex = index
    M->>S: applyActiveTool(year, month, day, slot)
    S->>S: setSlotState(...)
    S->>C: saveDiary()（即時）
    C->>C: writeChunkedCookie('sleepnote_diary', json)

    U->>M: 同じ日（行）の中で pointermove
    M->>S: applyActiveTool(...)（lastIndex からの全スロット）
    S->>C: saveDiary()（即時）

    U->>M: pointerup
    M->>M: painting = false; lastIndex = null
```

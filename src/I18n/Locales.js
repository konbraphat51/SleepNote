// SleepNote — UI strings for the supported locales.

export const Locale = Object.freeze({
  En: 'en',
  Ja: 'ja',
})

export const Locales = Object.freeze({
  en: Object.freeze({
    appTitle: 'SleepNote',
    appTagline: 'Sleep diary',
    today: 'Today',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    undo: 'Undo',
    redo: 'Redo',
    toolsTitle: 'Tools',
    toolSleep: 'Sleep',
    toolAwakeInBed: 'Awake in bed',
    toolSleepiness: 'Daytime sleepiness',
    toolForgot: 'Forgot to record',
    toolEraser: 'Eraser',
    toolMedication: 'Medication',
    toolMeal: 'Meal',
    toolCoffee: 'Coffee',
    moodTitle: 'Mood',
    toolMood: 'Mood (1–10)',
    moodScoreLabel: 'Mood score to write (0 = 10)',
    customFillsTitle: 'Custom fills',
    customDefault1: 'Custom 1',
    customDefault2: 'Custom 2',
    customDefault3: 'Custom 3',
    iconsTitle: 'Icons',
    dataTitle: 'Data',
    exportJson: 'Export JSON',
    importJson: 'Import JSON',
    exportPdf: 'PDF / Print',
    exportPng: 'Save PNG',
    exportPngFailed: 'Could not create the PNG image.',
    languageLabel: '日本語',
    legendTitle: 'Legend',
    legendSleep: 'Sleep',
    legendAwakeInBed: 'Awake in bed',
    legendSleepiness: 'Daytime sleepiness',
    legendForgot: 'Forgot to record',
    legendMedication: 'Medication',
    legendMeal: 'Meal',
    legendCoffee: 'Coffee',
    legendMood: 'Mood score',
    dayHeader: 'Day',
    sleepTotalHeader: 'Sleep',
    toolTouchDragPaint: 'Drag paint',
    viewMonth: 'Month',
    viewDay: 'Day',
    previousDay: 'Previous day',
    nextDay: 'Next day',
    noteHeader: 'Notes',
    notePlaceholder: 'Note…',
    importSuccess: 'Data imported.',
    importError: 'Failed to import data.',
    purgeConfirm:
      'Cookie storage is full. Delete the oldest month ({month}) to make room? This cannot be undone, so use "Export JSON" first if you want a backup.',
    storageNearLimit:
      'Cookie storage is {percent}% full. New entries may soon fail to save. Please back up with "Export JSON".',
    saveFailed:
      'Could not save to the browser cookie (storage full or cookies disabled). Please use "Export JSON" to back up your data.',
    importInvalid: 'Invalid file format.',
    cookieWarning:
      'Data is stored in a browser cookie (up to about 4 KB; limited). This means your data is never sent anywhere and stays on your device. If you want to keep it permanently, use "Export JSON".',
    repositoryLink: 'GitHub repository',
    months: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ],
    weekdaysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  }),
  ja: Object.freeze({
    appTitle: 'SleepNote',
    appTagline: '睡眠日誌',
    today: '今日',
    previousMonth: '前の月',
    nextMonth: '次の月',
    undo: '元に戻す',
    redo: 'やり直す',
    toolsTitle: 'ツール',
    toolSleep: '睡眠',
    toolAwakeInBed: '在床覚醒',
    toolSleepiness: '活動中眠気',
    toolForgot: '記録忘れ',
    toolEraser: '消しゴム',
    toolMedication: '服薬',
    toolMeal: '食事',
    toolCoffee: 'コーヒー',
    moodTitle: '気分',
    toolMood: '気分（1〜10）',
    moodScoreLabel: '書き込む気分の数値（0は10）',
    customFillsTitle: 'カスタム塗り',
    customDefault1: 'カスタム1',
    customDefault2: 'カスタム2',
    customDefault3: 'カスタム3',
    iconsTitle: 'アイコン',
    dataTitle: 'データ',
    exportJson: 'JSONを書き出す',
    importJson: 'JSONを読み込む',
    exportPdf: 'PDF / 印刷',
    exportPng: 'PNGで保存',
    exportPngFailed: 'PNG画像を作成できませんでした。',
    languageLabel: 'English',
    legendTitle: '凡例',
    legendSleep: '睡眠',
    legendAwakeInBed: '在床覚醒',
    legendSleepiness: '活動中眠気',
    legendForgot: '記録忘れ',
    legendMedication: '服薬',
    legendMeal: '食事',
    legendCoffee: 'コーヒー',
    legendMood: '気分の数値',
    dayHeader: '日',
    sleepTotalHeader: '睡眠時間',
    toolTouchDragPaint: 'ドラッグ塗り',
    viewMonth: '月',
    viewDay: '日',
    previousDay: '前の日',
    nextDay: '次の日',
    noteHeader: '備考',
    notePlaceholder: 'メモ…',
    importSuccess: 'データを読み込みました。',
    importError: 'データの読み込みに失敗しました。',
    purgeConfirm:
      'Cookieの保存容量が満杯です。空きを作るため、最も古い月（{month}）のデータを削除しますか？元に戻せません。バックアップが必要な場合は先に「JSONを書き出す」を実行してください。',
    storageNearLimit:
      'Cookieの保存容量が{percent}%に達しています。まもなく新しい入力を保存できなくなる可能性があります。「JSONを書き出す」でバックアップしてください。',
    saveFailed:
      'ブラウザのCookieに保存できませんでした（容量超過、またはCookie無効）。「JSONを書き出す」でバックアップしてください。',
    importInvalid: 'ファイル形式が正しくありません。',
    cookieWarning:
      'データはブラウザのCookie（約4KBまで）に保存されます（上限有り）。つまり、このデータは外部へ送信されず、あなたの端末の中で完結します。もし永続的に保存したい場合は「JSONを書き出す」をご活用ください。',
    repositoryLink: 'GitHubレポジトリ',
    months: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    weekdaysShort: ['日', '月', '火', '水', '木', '金', '土'],
  }),
})

// Resolve a translation key for a locale, falling back to English.
export function translate(locale, key) {
  const table = Locales[locale] ?? Locales.en
  return table[key] ?? Locales.en[key] ?? key
}

// Localized "November 2026" / "2026年11月" title.
export function formatMonthTitle(locale, year, monthIndex) {
  const monthName = translate(locale, 'months')[monthIndex]
  return locale === Locale.Ja ? `${year}年${monthName}` : `${monthName} ${year}`
}

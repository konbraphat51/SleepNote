// SleepNote — i18n composable bound to the active language in the store.

import { useDiaryStore } from '../Composables/DiaryStore.js'
import { translate, formatMonthTitle } from './Locales.js'

export function useI18n() {
  const { state } = useDiaryStore()

  // Translate a key using the current language, filling {name} placeholders in string values.
  const t = (key, params = {}) => {
    const value = translate(state.language, key)
    if (typeof value !== 'string') return value
    return value.replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match)
  }

  // Localized month title for a year/month.
  const monthTitle = (year, monthIndex) => formatMonthTitle(state.language, year, monthIndex)

  return { t, monthTitle }
}

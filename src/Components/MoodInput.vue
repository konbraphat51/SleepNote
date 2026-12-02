<script>
// SleepNote — single-cell numeric input for the daily mood score (1–10).

import { computed } from 'vue'
import { parseMood } from '../Utils/MoodUtil.js'
import { useI18n } from '../I18n/useI18n.js'

export default {
  name: 'MoodInput',
  props: {
    // Current score, or null when unset.
    score: { type: Number, default: null },
  },
  emits: ['update'],
  setup(props, { emit }) {
    const { t } = useI18n()
    const displayText = computed(() => (props.score === null ? '' : String(props.score)))

    // Normalize the typed text, reflect it in the field, and report the score.
    function onInput(event) {
      const parsed = parseMood(event.target.value)
      event.target.value = parsed === null ? '' : String(parsed)
      emit('update', parsed)
    }

    return { t, displayText, onInput }
  },
}
</script>

<template>
  <input
    class="mood-input"
    type="text"
    inputmode="numeric"
    autocomplete="off"
    :value="displayText"
    :aria-label="t('moodHeader')"
    @focus="$event.target.select()"
    @input="onInput"
  />
</template>

<style scoped>
.mood-input {
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 0;
  font: inherit;
  font-size: 0.72rem;
  text-align: center;
  color: var(--color-text);
  background: transparent;
  border: none;
  outline: none;
  -webkit-user-select: text;
  user-select: text;
}

.mood-input:focus {
  background: var(--color-accent-soft);
}

/* 16px keeps iOS from zooming when the field is focused. */
@media screen and (max-width: 640px) {
  .mood-input {
    font-size: 16px;
  }
}
</style>

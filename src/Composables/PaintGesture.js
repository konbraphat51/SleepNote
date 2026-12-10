// SleepNote — shared pointer gestures for painting slots: tap, drag, and right-click erase.

import { ref } from 'vue'
import { useDiaryStore } from './DiaryStore.js'
import { SlotsPerDay } from '../Constants/DiaryConstants.js'

// Find the slot cell under a pointer position; null when the pointer is not on a slot.
function cellAt(clientX, clientY) {
  const el = document.elementFromPoint(clientX, clientY)
  const cell = el?.closest?.('[data-slot]')
  if (!cell) return null
  return { day: Number(cell.dataset.day), slot: Number(cell.dataset.slot) }
}

function toIndex({ day, slot }) {
  return (day - 1) * SlotsPerDay + slot
}

function fromIndex(index) {
  return {
    day: Math.floor(index / SlotsPerDay) + 1,
    slot: index % SlotsPerDay,
  }
}

// Pointer handlers for any element holding [data-day][data-slot] cells in the visible month.
export function usePaintGesture() {
  const { state, applyActiveTool, tapActiveTool, clearSlot, captureSlot, restoreSlot } =
    useDiaryStore()

  const painting = ref(false)
  // Linear slot index (day-major) last painted in the current drag; null when not dragging.
  let lastIndex = null
  // Day row where the current stroke started, and the last slot painted inside it.
  let homeDay = null
  let lastHomeIndex = null
  // Original contents of slots painted outside the home row, keyed by linear index.
  let offRowOriginals = new Map()
  // Touch tap waiting for pointerup; cancelled if the browser starts scrolling instead.
  let pendingTap = null

  // Start a tap, an icon/mood write, or a drag stroke under the pointer.
  function onPointerDown(event) {
    if (event.button !== 0) return
    const cell = cellAt(event.clientX, event.clientY)
    if (!cell) return
    // Touch without drag-paint: wait for pointerup so a swipe scrolls instead of painting.
    if (event.pointerType === 'touch' && !state.touchDragPaint) {
      pendingTap = cell
      return
    }
    if (state.activeTool.kind !== 'state') {
      applyActiveTool(state.viewYear, state.viewMonth, cell.day, cell.slot)
      return
    }
    painting.value = true
    lastIndex = toIndex(cell)
    lastHomeIndex = lastIndex
    homeDay = cell.day
    offRowOriginals = new Map()
    applyActiveTool(state.viewYear, state.viewMonth, cell.day, cell.slot)
  }

  // Paint one slot; slots outside the home row remember their original contents for revert.
  function paintSlot(index) {
    const { day, slot } = fromIndex(index)
    if (day !== homeDay && !offRowOriginals.has(index)) {
      offRowOriginals.set(index, captureSlot(state.viewYear, state.viewMonth, day, slot))
    }
    applyActiveTool(state.viewYear, state.viewMonth, day, slot)
  }

  // Undo everything the stroke painted outside the home row.
  function revertOffRow() {
    for (const [index, snapshot] of offRowOriginals) {
      const { day, slot } = fromIndex(index)
      restoreSlot(state.viewYear, state.viewMonth, day, slot, snapshot)
    }
    offRowOriginals.clear()
  }

  // Paint every slot between the last painted one and this cell, so fast or off-row moves leave no gaps.
  function paintTo(cell) {
    const target = toIndex(cell)
    // Returning to the home row discards the off-row paint and resumes from the last home-row slot.
    if (cell.day === homeDay && lastIndex !== null && fromIndex(lastIndex).day !== homeDay) {
      revertOffRow()
      lastIndex = lastHomeIndex
    }
    const step = target >= lastIndex ? 1 : -1
    for (let i = lastIndex + step; i !== target + step; i += step) paintSlot(i)
    lastIndex = target
    if (cell.day === homeDay) lastHomeIndex = target
  }

  // Continue a drag stroke; returns the cell under the pointer, or null when off a slot.
  function onPointerMove(event) {
    const cell = cellAt(event.clientX, event.clientY)
    if (!cell) return null
    if (painting.value && state.activeTool.kind === 'state' && lastIndex !== null) {
      paintTo(cell)
    }
    return cell
  }

  // A lifted touch that never turned into a scroll counts as a tap (tapping a filled slot clears it).
  function onPointerUp() {
    if (pendingTap) {
      tapActiveTool(state.viewYear, state.viewMonth, pendingTap.day, pendingTap.slot)
      pendingTap = null
    }
    stopPainting()
  }

  function onPointerCancel() {
    pendingTap = null
    stopPainting()
  }

  function onPointerLeave() {
    pendingTap = null
    stopPainting()
  }

  function stopPainting() {
    painting.value = false
    lastIndex = null
    lastHomeIndex = null
    homeDay = null
    offRowOriginals = new Map()
  }

  // Right-click a slot to erase its fill, icons, and mood score (same as the eraser tool).
  function onContextMenu(event) {
    const cell = cellAt(event.clientX, event.clientY)
    if (!cell) return
    event.preventDefault()
    clearSlot(state.viewYear, state.viewMonth, cell.day, cell.slot)
  }

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
    onContextMenu,
  }
}

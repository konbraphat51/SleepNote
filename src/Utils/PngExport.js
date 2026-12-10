// SleepNote — renders the diary area to a PNG image and downloads it.

import { toPng } from 'html-to-image'

/** Id of the element that holds the month board (or day view) and the legend. */
export const CaptureAreaId = 'capture-area'

// Class on <html> that forces the light palette and a fixed-width, print-like layout.
const capturingClass = 'is-capturing'

// Wait for the browser to apply the layout change before measuring.
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

/**
 * Captures the diary area as a PNG and triggers a download.
 * @param {string} fileName - Name of the downloaded file.
 */
export async function exportPng(fileName) {
  const target = document.getElementById(CaptureAreaId)
  if (!target) throw new Error('Capture area not found')

  document.documentElement.classList.add(capturingClass)
  try {
    await nextFrame()
    const dataUrl = await toPng(target, { pixelRatio: 2, backgroundColor: '#ffffff' })
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = fileName
    link.click()
  } finally {
    document.documentElement.classList.remove(capturingClass)
  }
}

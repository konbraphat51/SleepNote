// SleepNote — minimal cookie reader/writer used for persistence.

const DefaultExpireDays = 365

// Read and URL-decode a cookie by name, or null when absent.
export function readCookie(name) {
  const prefix = `${name}=`
  const parts = document.cookie.split('; ')
  for (const part of parts) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length))
    }
  }
  return null
}

// Write a cookie with a URL-encoded value.
export function writeCookie(name, value, expireDays = DefaultExpireDays) {
  const expires = new Date(Date.now() + expireDays * 24 * 60 * 60 * 1000).toUTCString()
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`
}

// Remove a cookie by expiring it.
export function deleteCookie(name) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`
}

// --- Chunked cookies: a value larger than one cookie is split across several ---

// Max URL-encoded characters per chunk (browsers cap a whole cookie at ~4096 bytes).
const MaxChunkLength = 3500
// Chunk count treated as full: stays under the ~150 cookies/site browsers allow, leaving room for other cookies.
export const ChunkBudget = 100

// Split a string into pieces whose URL-encoded form fits a cookie, never cutting an escape.
function splitForCookie(value) {
  const chunks = []
  let current = ''
  let currentLength = 0
  for (const char of value) {
    const encodedLength = encodeURIComponent(char).length
    if (currentLength + encodedLength > MaxChunkLength) {
      chunks.push(current)
      current = ''
      currentLength = 0
    }
    current += char
    currentLength += encodedLength
  }
  chunks.push(current)
  return chunks
}

// Read a chunked value, or null when absent or incomplete.
export function readChunkedCookie(name) {
  const count = Number(readCookie(`${name}_n`))
  if (!Number.isInteger(count) || count < 1) return null
  let value = ''
  for (let index = 0; index < count; index++) {
    const chunk = readCookie(`${name}_${index}`)
    if (chunk === null) return null
    value += chunk
  }
  return value
}

// Write a value across as many cookies as needed; returns whether it read back intact and how many chunks it used.
export function writeChunkedCookie(name, value, expireDays = DefaultExpireDays) {
  const chunks = splitForCookie(value)
  chunks.forEach((chunk, index) => writeCookie(`${name}_${index}`, chunk, expireDays))
  writeCookie(`${name}_n`, String(chunks.length), expireDays)
  // Drop leftovers from a previously longer value.
  for (let index = chunks.length; index < ChunkBudget * 2; index++) {
    if (readCookie(`${name}_${index}`) === null) break
    deleteCookie(`${name}_${index}`)
  }
  return { isStored: readChunkedCookie(name) === value, chunkCount: chunks.length }
}

// Count the chunks currently stored under a name (0 when absent).
export function countChunkedCookie(name) {
  const count = Number(readCookie(`${name}_n`))
  return Number.isInteger(count) && count > 0 ? count : 0
}

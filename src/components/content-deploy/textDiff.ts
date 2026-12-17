export interface DiffPart<T> {
  kind: 'same' | 'added' | 'removed'
  value: T
}

// Past this, comparing is slow and the result is too long to read anyway.
const MAX_CELLS = 400_000

/** Longest common subsequence of two lists, as what stayed, came and went. */
export function diffLists<T>(before: T[], after: T[], same: (a: T, b: T) => boolean = Object.is): DiffPart<T>[] | null {
  const n = before.length
  const m = after.length
  if (n * m > MAX_CELLS) return null
  const width = m + 1
  const lengths = new Uint32Array((n + 1) * width)
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lengths[i * width + j] = same(before[i], after[j])
        ? lengths[(i + 1) * width + j + 1] + 1
        : Math.max(lengths[(i + 1) * width + j], lengths[i * width + j + 1])
    }
  }
  const parts: DiffPart<T>[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (same(before[i], after[j])) {
      parts.push({ kind: 'same', value: after[j] })
      i++
      j++
    } else if (lengths[(i + 1) * width + j] >= lengths[i * width + j + 1]) {
      parts.push({ kind: 'removed', value: before[i++] })
    } else {
      parts.push({ kind: 'added', value: after[j++] })
    }
  }
  while (i < n) parts.push({ kind: 'removed', value: before[i++] })
  while (j < m) parts.push({ kind: 'added', value: after[j++] })
  return parts
}

/** Compares two texts word by word. Neighbours of the same kind are joined. */
export function diffWords(before: string, after: string): DiffPart<string>[] | null {
  const words = (text: string) => text.match(/\s+|[^\s]+/g) ?? []
  const parts = diffLists(words(before), words(after), (a, b) => a === b)
  if (!parts) return null
  const joined: DiffPart<string>[] = []
  for (const part of parts) {
    const last = joined[joined.length - 1]
    if (last && last.kind === part.kind) last.value += part.value
    else joined.push({ ...part })
  }
  return joined
}

/** Text that people read in a piece of HTML. */
export function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html.replace(/<(br|\/p|\/div|\/li|\/h\d)\s*\/?>/gi, '$&\n'), 'text/html')
  return (doc.body.textContent ?? '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

export const looksLikeHtml = (text: string) => /<\/?[a-z][^>]*>/i.test(text)

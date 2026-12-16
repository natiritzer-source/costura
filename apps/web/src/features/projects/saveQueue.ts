// Saves one change at a time, each built from the last saved version, so two
// fields saved in a quick row never overwrite each other.
export function saveQueue<T extends object>(
  initial: T,
  persist: (next: T) => Promise<T>,
) {
  let latest = initial
  let tail: Promise<unknown> = Promise.resolve()
  return {
    // The last version the server saved.
    saved: () => latest,
    save(change: (current: T) => Partial<T>): Promise<T> {
      const run = tail.then(async () => {
        latest = await persist({ ...latest, ...change(latest) })
        return latest
      })
      tail = run.catch(() => undefined)
      return run
    },
  }
}

import { onBeforeUnmount, ref } from 'vue'

export function useClipboard() {
  const copyStatus = ref<'copied' | 'copyError' | null>(null)
  let timeout: number | undefined

  async function copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text)
      copyStatus.value = 'copied'
    } catch {
      copyStatus.value = 'copyError'
    }
    clearTimeout(timeout)
    timeout = window.setTimeout(() => {
      copyStatus.value = null
    }, 3500)
  }

  onBeforeUnmount(() => clearTimeout(timeout))

  return { copyStatus, copy }
}

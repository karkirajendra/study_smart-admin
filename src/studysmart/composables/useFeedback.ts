import { reactive } from 'vue'

/**
 * App-wide feedback: a snackbar for confirmations ("Saved", "Deleted") and a confirm dialog that returns a promise,
 * so pages can write `if (await confirm({...})) ...` instead of window.confirm.
 */
interface ConfirmOptions {
  title: string
  text?: string
  confirmText?: string
  color?: string
}

const state = reactive({
  snack: { show: false, text: '', color: 'success' as string },
  confirm: { show: false, title: '', text: '', confirmText: 'Confirm', color: 'error' as string },
})

let resolver: ((value: boolean) => void) | null = null

export function useFeedback() {
  const notify = (text: string, color: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    state.snack = { show: true, text, color }
  }

  const confirm = (options: ConfirmOptions) =>
    new Promise<boolean>((resolve) => {
      // A dialog that is still open is answered "no" before the new one opens.
      resolver?.(false)
      resolver = resolve
      Object.assign(state.confirm, { show: true, title: options.title, text: options.text ?? '', confirmText: options.confirmText ?? 'Confirm', color: options.color ?? 'error' })
    })

  const answer = (value: boolean) => {
    state.confirm.show = false
    resolver?.(value)
    resolver = null
  }

  return { state, notify, confirm, answer }
}

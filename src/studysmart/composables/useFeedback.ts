import { useConfirm } from '@/composable/useConfirmDialogBox'
import { showErrorMsg, showInfo, showSuccess } from '@/composable/useSnotify'

/**
 * Toasts and confirmations for the admin, using the same libraries as the consultancy admin:
 * vue3-notification (toasts) and vue3-confirm-dialog-box (confirm dialogs).
 * Call it in a component's setup, then use notify() and confirm() anywhere in that component.
 */
interface ConfirmOptions {
  title: string
  text?: string
  confirmText?: string
  color?: string
}

export function useFeedback() {
  const confirmDialog = useConfirm()

  const notify = (text: string, color: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    if (color === 'error') showErrorMsg(text)
    else if (color === 'info' || color === 'warning') showInfo(text)
    else showSuccess(text)
  }

  const confirm = async (options: ConfirmOptions): Promise<boolean> => {
    if (!confirmDialog) return false
    const result = await confirmDialog({
      title: options.title,
      message: options.text ?? 'Are you sure?',
      button: { yes: options.confirmText ?? 'Confirm', no: 'Cancel' },
    })

    return result.confirmed === true
  }

  return { notify, confirm }
}

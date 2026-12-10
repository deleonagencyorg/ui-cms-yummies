import i18n from '@/i18n'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { languageActions, type CreateLanguageRequest, type UpdateLanguageRequest } from '@/actions/languages'
import { toast } from 'sonner'

export const useCreateLanguage = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateLanguageRequest) => languageActions.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['languages'] })
      toast.success(i18n.t('Language created successfully!'))
    },
    onError: (error: unknown) => {
      toast.error((error as { response?: { data?: { error?: string } } }).response?.data?.error || i18n.t('Failed to create language'))
    },
  })
}

export const useUpdateLanguage = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ code, data }: { code: string; data: UpdateLanguageRequest }) =>
      languageActions.update(code, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['languages'] })
      toast.success(i18n.t('Language updated successfully!'))
    },
    onError: (error: unknown) => {
      toast.error((error as { response?: { data?: { error?: string } } }).response?.data?.error || i18n.t('Failed to update language'))
    },
  })
}

export const useDeleteLanguage = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (code: string) => languageActions.delete(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['languages'] })
      toast.success(i18n.t('Language deleted successfully!'))
    },
    onError: (error: unknown) => {
      toast.error((error as { response?: { data?: { error?: string } } }).response?.data?.error || i18n.t('Failed to delete language'))
    },
  })
}

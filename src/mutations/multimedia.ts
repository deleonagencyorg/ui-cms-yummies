import i18n from '@/i18n'
import { useMutation, useQueryClient, type UseMutationOptions } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  multimediaActions,
  type MultimediaResponse,
  type CreateMultimediaRequest,
  type UpdateMultimediaRequest,
  type MoveMultimediaRequest,
} from '@/actions/multimedia'
import type { MediaUse } from '@/actions/content'
import { contentTypeLabel } from '@/components/content-deploy/labels'
import { MULTIMEDIA_KEYS } from '@/queries/multimedia'
import { FOLDER_KEYS } from '@/queries/folders'

function extractError(error: unknown, fallback: string): string {
  return (error as { response?: { data?: { error?: string } } }).response?.data?.error || fallback
}

/** Where a file that cannot be deleted is shown. */
function describeUses(error: unknown): string | undefined {
  const data = (error as { response?: { data?: { code?: string; details?: MediaUse[] } } }).response?.data
  if (data?.code !== 'media_in_use') return undefined
  const uses = data.details ?? []
  const lines = uses.slice(0, 5).map((use) => {
    const places = [...(use.draft ? [i18n.t('Draft')] : []), ...use.environments]
    return `${use.title} (${contentTypeLabel(i18n.t, use.type)}: ${places.join(', ')})`
  })
  if (uses.length > 5) lines.push(`+${uses.length - 5}`)
  return lines.join(' · ')
}

export const useUploadMultimedia = (
  options?: Omit<UseMutationOptions<MultimediaResponse, Error, CreateMultimediaRequest>, 'mutationFn'>
) => {
  const queryClient = useQueryClient()

  return useMutation<MultimediaResponse, Error, CreateMultimediaRequest>({
    ...options,
    mutationFn: multimediaActions.create,
    onSuccess: async (data, variables, context, mutation) => {
      await queryClient.invalidateQueries({ queryKey: MULTIMEDIA_KEYS.lists() })
      await queryClient.invalidateQueries({ queryKey: FOLDER_KEYS.contents() })
      toast.success(i18n.t('File uploaded successfully!'))
      options?.onSuccess?.(data, variables, context, mutation)
    },
    onError: (error, variables, context, mutation) => {
      toast.error(extractError(error, i18n.t('Failed to upload file.')))
      options?.onError?.(error, variables, context, mutation)
    },
  })
}

export const useUpdateMultimedia = (
  options?: Omit<
    UseMutationOptions<MultimediaResponse, Error, { id: string; data: UpdateMultimediaRequest }>,
    'mutationFn'
  >
) => {
  const queryClient = useQueryClient()

  return useMutation<MultimediaResponse, Error, { id: string; data: UpdateMultimediaRequest }>({
    ...options,
    mutationFn: ({ id, data }) => multimediaActions.update(id, data),
    onSuccess: async (data, variables, context, mutation) => {
      await queryClient.invalidateQueries({ queryKey: MULTIMEDIA_KEYS.lists() })
      await queryClient.invalidateQueries({ queryKey: FOLDER_KEYS.contents() })
      await queryClient.invalidateQueries({ queryKey: MULTIMEDIA_KEYS.detail(variables.id) })
      toast.success(i18n.t('Media updated successfully!'))
      options?.onSuccess?.(data, variables, context, mutation)
    },
    onError: (error, variables, context, mutation) => {
      toast.error(extractError(error, i18n.t('Failed to update media')))
      options?.onError?.(error, variables, context, mutation)
    },
  })
}

export const useDeleteMultimedia = (
  options?: Omit<UseMutationOptions<void, Error, string>, 'mutationFn'>
) => {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    ...options,
    mutationFn: multimediaActions.delete,
    onSuccess: async (data, variables, context, mutation) => {
      await queryClient.invalidateQueries({ queryKey: MULTIMEDIA_KEYS.lists() })
      await queryClient.invalidateQueries({ queryKey: FOLDER_KEYS.contents() })
      queryClient.removeQueries({ queryKey: MULTIMEDIA_KEYS.detail(variables) })
      toast.success(i18n.t('Media deleted successfully!'))
      options?.onSuccess?.(data, variables, context, mutation)
    },
    onError: (error, variables, context, mutation) => {
      const uses = describeUses(error)
      if (uses === undefined) {
        toast.error(extractError(error, i18n.t('Failed to delete media')))
      } else {
        toast.error(i18n.t('This file is in use. Remove it from the content that shows it first.'), { description: uses, duration: 10_000 })
      }
      options?.onError?.(error, variables, context, mutation)
    },
  })
}

export const useMoveMultimedia = (
  options?: Omit<
    UseMutationOptions<MultimediaResponse, Error, { id: string; data: MoveMultimediaRequest }>,
    'mutationFn'
  >
) => {
  const queryClient = useQueryClient()

  return useMutation<MultimediaResponse, Error, { id: string; data: MoveMultimediaRequest }>({
    ...options,
    mutationFn: ({ id, data }) => multimediaActions.move(id, data),
    onSuccess: async (data, variables, context, mutation) => {
      await queryClient.invalidateQueries({ queryKey: MULTIMEDIA_KEYS.lists() })
      await queryClient.invalidateQueries({ queryKey: FOLDER_KEYS.contents() })
      await queryClient.invalidateQueries({ queryKey: MULTIMEDIA_KEYS.detail(variables.id) })
      toast.success(i18n.t('Media moved successfully!'))
      options?.onSuccess?.(data, variables, context, mutation)
    },
    onError: (error, variables, context, mutation) => {
      toast.error(extractError(error, i18n.t('Failed to move media')))
      options?.onError?.(error, variables, context, mutation)
    },
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '../auth/SessionContext.jsx'
import { queryKeys } from '../../lib/queryKeys.js'
import { createRecurring, deleteRecurring, listRecurring, updateRecurring } from './service.js'

export function useRecurring() {
  const { user, isConfigured } = useSession()
  return useQuery({
    queryKey: queryKeys.recurring,
    queryFn: listRecurring,
    enabled: isConfigured && Boolean(user),
  })
}

export function useRecurringMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.recurring })

  return {
    create: useMutation({ mutationFn: createRecurring, onSuccess: invalidate }),
    update: useMutation({
      mutationFn: ({ id, values }) => updateRecurring(id, values),
      onSuccess: invalidate,
    }),
    remove: useMutation({ mutationFn: deleteRecurring, onSuccess: invalidate }),
  }
}

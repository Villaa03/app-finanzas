import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '../auth/SessionContext.jsx'
import { queryKeys } from '../../lib/queryKeys.js'
import { createAccount, deleteAccount, listAccounts, updateAccount } from './service.js'

export function useAccounts() {
  const { user, isConfigured } = useSession()
  return useQuery({
    queryKey: queryKeys.accounts,
    queryFn: listAccounts,
    enabled: isConfigured && Boolean(user),
  })
}

export function useAccountMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.accounts })

  return {
    create: useMutation({ mutationFn: createAccount, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, values }) => updateAccount(id, values), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: deleteAccount, onSuccess: invalidate }),
  }
}

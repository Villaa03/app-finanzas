import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '../auth/SessionContext.jsx'
import { queryKeys } from '../../lib/queryKeys.js'
import { createTransaction, deleteTransaction, listCategories, listTransactions, updateTransaction } from './service.js'

export function useCategories() {
  const { user, isConfigured } = useSession()
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: listCategories,
    enabled: isConfigured && Boolean(user),
  })
}

export function useTransactions() {
  const { user, isConfigured } = useSession()
  return useQuery({
    queryKey: queryKeys.transactions,
    queryFn: listTransactions,
    enabled: isConfigured && Boolean(user),
  })
}

export function useTransactionMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.transactions })

  return {
    create: useMutation({ mutationFn: createTransaction, onSuccess: invalidate }),
    update: useMutation({
      mutationFn: ({ id, values }) => updateTransaction(id, values),
      onSuccess: invalidate,
    }),
    remove: useMutation({ mutationFn: deleteTransaction, onSuccess: invalidate }),
  }
}

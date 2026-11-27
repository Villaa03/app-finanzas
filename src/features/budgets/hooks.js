import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '../auth/SessionContext.jsx'
import { queryKeys } from '../../lib/queryKeys.js'
import { createBudget, deleteBudget, listBudgets, updateBudget } from './service.js'

export function useBudgets(monthKey = null) {
  const { user, isConfigured } = useSession()
  return useQuery({
    queryKey: [...queryKeys.budgets, monthKey ?? 'all'],
    queryFn: () => listBudgets(monthKey),
    enabled: isConfigured && Boolean(user),
  })
}

export function useBudgetMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.budgets })

  return {
    create: useMutation({ mutationFn: createBudget, onSuccess: invalidate }),
    update: useMutation({
      mutationFn: ({ id, values }) => updateBudget(id, values),
      onSuccess: invalidate,
    }),
    remove: useMutation({ mutationFn: deleteBudget, onSuccess: invalidate }),
  }
}

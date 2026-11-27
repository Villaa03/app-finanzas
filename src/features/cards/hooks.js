import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '../auth/SessionContext.jsx'
import { queryKeys } from '../../lib/queryKeys.js'
import {
  createCard,
  createInstallmentPlan,
  deleteCard,
  deleteInstallmentPlan,
  listCards,
  listInstallmentPlans,
  updateCard,
  updateInstallmentPlan,
} from './service.js'

function useEnabled() {
  const { user, isConfigured } = useSession()
  return isConfigured && Boolean(user)
}

export function useCards() {
  const enabled = useEnabled()
  return useQuery({ queryKey: queryKeys.cards, queryFn: listCards, enabled })
}

export function useInstallmentPlans() {
  const enabled = useEnabled()
  return useQuery({
    queryKey: queryKeys.installmentPlans,
    queryFn: listInstallmentPlans,
    enabled,
  })
}

export function useCardMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.cards })
    queryClient.invalidateQueries({ queryKey: queryKeys.installmentPlans })
  }
  return {
    create: useMutation({ mutationFn: createCard, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, values }) => updateCard(id, values), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: deleteCard, onSuccess: invalidate }),
  }
}

export function useInstallmentMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.installmentPlans })
  return {
    create: useMutation({ mutationFn: createInstallmentPlan, onSuccess: invalidate }),
    update: useMutation({
      mutationFn: ({ id, values }) => updateInstallmentPlan(id, values),
      onSuccess: invalidate,
    }),
    remove: useMutation({ mutationFn: deleteInstallmentPlan, onSuccess: invalidate }),
  }
}

import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { getErrorMessage, getFieldErrors } from './errors'
import { showToast } from './toasts'

// One shared client, so the app and the helpers use the same cache
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => showToast(getErrorMessage(error)),
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      if (mutation.options.meta?.fieldErrors && Object.keys(getFieldErrors(error)).length > 0) return
      showToast(getErrorMessage(error))
    },
  }),
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})
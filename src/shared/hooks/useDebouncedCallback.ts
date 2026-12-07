import { useEffect, useRef } from 'react'

/** Retourne une version de `callback` qui ne s'exécute qu'après `delay` ms sans nouvel appel. */
export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delay: number,
): (...args: Args) => void {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const latestCallback = useRef(callback)

  // Toujours appeler la dernière version du callback (props/state à jour) sans relancer le délai.
  useEffect(() => {
    latestCallback.current = callback
  })

  // Pas d'appel après démontage.
  useEffect(() => () => clearTimeout(timer.current), [])

  return (...args: Args) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => latestCallback.current(...args), delay)
  }
}

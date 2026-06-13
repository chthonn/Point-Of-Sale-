import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getCurrency, hydrateCurrency, setCurrency as persistCurrency } from '../utils/currency'

const SettingsContext = createContext(null)

export function SettingsProvider({ children }) {
  const [currency, setCurrencyState] = useState(getCurrency())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    hydrateCurrency().then((code) => {
      setCurrencyState(code)
      setLoading(false)
    })
  }, [])

  async function setCurrency(code) {
    const next = await persistCurrency(code)
    setCurrencyState(next)
  }

  const value = useMemo(() => ({ currency, setCurrency, loading }), [currency, loading])

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  return useContext(SettingsContext)
}

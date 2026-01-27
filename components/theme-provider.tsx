'use client'

import * as React from 'react'

// Dark mode removed: ThemeProvider is now a simple passthrough
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}

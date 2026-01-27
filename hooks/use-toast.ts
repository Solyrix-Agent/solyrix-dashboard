"use client"

import * as React from "react"
import { toast as hotToast } from "react-hot-toast"

type ToastOptions = {
  title?: React.ReactNode
  description?: React.ReactNode
  variant?: "default" | "destructive"
  duration?: number
}

function renderContent(opts: ToastOptions) {
  // Only render the body (description) per request — styled at 14px
  if (opts.description) {
    return React.createElement("div", { style: { fontSize: "14px" } }, opts.description)
  }
  return ""
}

function toast({ title, description, variant, duration }: ToastOptions) {
  const content = renderContent({ title, description, variant })
  const baseStyle: React.CSSProperties = {
    background: "var(--background)",
    color: "var(--foreground)",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    padding: "12px",
    boxShadow: "none",
    fontSize: "14px",
  }

  if (variant === "destructive") {
    baseStyle.background = "hsl(var(--destructive))"
    baseStyle.color = "hsl(var(--destructive-foreground))"
    baseStyle.border = "1px solid rgba(0,0,0,0.06)"
  }

  const id = hotToast(content || "", {
    duration: duration ?? 4000,
    style: baseStyle,
  })

  return {
    id,
    dismiss: () => hotToast.dismiss(id),
    update: (opts: ToastOptions) =>
      hotToast(renderContent({ ...opts }) || "", {
        id,
        duration: opts.duration ?? duration,
        style: opts.variant === "destructive" ? { ...baseStyle, background: "hsl(var(--destructive))", color: "hsl(var(--destructive-foreground))" } : baseStyle,
      }),
  }
}

function useToast() {
  // Keep a stable API but delegate to react-hot-toast
  return {
    toast,
    dismiss: (id?: string) => hotToast.dismiss(id),
  }
}

export { useToast, toast }

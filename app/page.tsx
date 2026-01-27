import Image from "next/image"
import { LoginForm } from "@/app/login/page"

export default function Home() {
  return (
    <main className="relative flex h-screen flex-col items-center justify-center p-3 bg-theme-primary app-scrollable">
      {/* Aceternity Grid Background */}
      <div className="absolute inset-0 w-full h-full bg-grid-small pointer-events-none"></div>
      <div className="absolute inset-0 w-full h-full bg-transparent [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)] pointer-events-none"></div>

      {/* Glassmorphic Login Card */}
      <div className="relative z-10 w-full max-w-[420px] animate-fade-in">
        <div className="overflow-hidden rounded-xl border border-theme-secondary glass">
          {/* Header */}
          <div className="px-6 py-4 border-b border-theme-secondary">
            <div className="flex flex-col items-center justify-center gap-2 text-center">
              <div className="space-y-0.5">
                <Image
                  src="/logo.svg"
                  alt="Aceternity Logo"
                  width={108}
                  height={48}
                  className="mx-auto"
                />
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="p-6">
            <LoginForm />
          </div>
        </div>

        {/* Footer note */}
        <p className="mt-3 text-center text-xs text-muted-foreground">
          By signing in, you agree to our terms and conditions.
        </p>
      </div>
    </main>
  )
}

import Image from "next/image";
import Link from "next/link";
import { SignupForm } from "@/components/signup-form";

export default function SignupPage() {
  return (
    <main className="relative flex h-screen flex-col items-center justify-center p-3 bg-theme-primary app-scrollable">
      <div className="absolute inset-0 w-full h-full bg-grid-small pointer-events-none"></div>
      <div className="absolute inset-0 w-full h-full bg-background [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)] pointer-events-none"></div>

      <div className="relative z-10 w-full max-w-[420px] animate-fade-in">
        <div className="overflow-hidden rounded-xl border border-theme-secondary glass">
          <div className="px-6 py-4 border-b border-theme-secondary">
            <div className="flex flex-col items-center justify-center gap-2 text-center">
              <div className="space-y-0.5">
                <Image src="/logo.svg" alt="Aceternity Logo" width={108} height={48} className="mx-auto" />
                <h3 className="text-sm font-semibold mt-2">Create an account</h3>
              </div>
            </div>
          </div>

          <div className="p-6">
            <SignupForm />
          </div>
        </div>

        <div className="mt-3 text-center">
          <div className="mt-2">
            <p className="mt-1">
              <span className="text-xs text-muted-foreground inline">Already have an account?</span>{" "}
              <Link
                href="/"
                className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors duration-200 underline underline-offset-2 decoration-1"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

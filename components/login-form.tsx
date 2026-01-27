import { LoginForm as AppLoginForm } from "@/app/login/page";

// Re-export to preserve the old import path for components expecting
// `components/login-form.tsx`. This keeps backward compatibility while
// the login form lives in `app/login/page.tsx`.
export const LoginForm = AppLoginForm;
export default AppLoginForm;

import { login } from "./actions";
import { googleConfig, passwordEnabled } from "@/lib/google-config";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; lang?: string }>;
}) {
  const { error, lang } = await searchParams;
  const es = lang !== "en";
  const google = !!googleConfig();
  const password = passwordEnabled() && !!process.env.ADMIN_PASSWORD;
  return (
    <main
      lang={es ? "es" : "en"}
      className="min-h-screen grid place-items-center bg-[#fff8eb] text-[#211b40] p-5"
    >
      <section className="w-full max-w-md bg-white border-2 rounded-3xl shadow-[5px_5px_0_#211b40] p-8 flex flex-col gap-6">
        <div className="flex justify-between font-bold text-[#ad004b]">
          <a href={es ? "/?lang=es" : "/"}>☀ Podoi</a>
          <a href={es ? "/admin/login?lang=en" : "/admin/login"}>
            {es ? "English" : "Español"}
          </a>
        </div>
        <h1 className="font-serif font-bold text-4xl">
          {es ? "Editor privado" : "Private editor"}
        </h1>
        {error && (
          <p role="alert">
            {es
              ? "No se pudo iniciar sesión. Revise su cuenta y vuelva a intentarlo."
              : "Sign-in failed. Check your account and try again."}
          </p>
        )}
        {google && (
          <a
            className="rounded-full text-center border border-slate-500 py-3 font-semibold hover:bg-slate-50"
            href="/admin/login/google"
          >
            {es ? "Continuar con Google" : "Continue with Google"}
          </a>
        )}
        {password && (
          <form action={login} className="grid gap-4">
            <label htmlFor="password">{es ? "Contraseña" : "Password"}</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="border rounded-xl p-3"
            />
            <button
              type="submit"
              className="rounded-full p-3 bg-[#bd0052] text-white font-bold"
            >
              {es ? "Entrar con contraseña" : "Sign in with password"}
            </button>
          </form>
        )}
        {!password && !google && (
          <p>
            {es
              ? "El acceso está deshabilitado. Revise la configuración del editor."
              : "Access disabled. Check the editor settings."}
          </p>
        )}
      </section>
    </main>
  );
}

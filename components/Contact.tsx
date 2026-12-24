"use client";

import { useState } from "react";

type Status = "idle" | "loading" | "success" | "error";

export default function Contact({ es = false }: { es?: boolean }) {
  const text = (en: string, mx: string) => es ? mx : en;
  const field = "rounded-xl bg-white border border-[#211b40] px-4 py-2.5 text-base text-[#211b40] placeholder-slate-500 focus:outline-[#bd0052]";
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    setError("");

    const form = e.currentTarget;
    const data = {
      name: (form.elements.namedItem("name") as HTMLInputElement).value,
      email: (form.elements.namedItem("email") as HTMLInputElement).value,
      message: (form.elements.namedItem("message") as HTMLTextAreaElement).value,
    };

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        setError(res.status === 400
          ? text("Complete all three fields.", "Complete los tres campos.")
          : text("The message could not be sent. Please try again later.", "No se pudo enviar su mensaje. Inténtelo más tarde."));
        setStatus("error");
        return;
      }

      setStatus("success");
      form.reset();
    } catch {
      setError(text("Check your connection and try again.", "Revise su conexión y vuelva a intentarlo."));
      setStatus("error");
    }
  }

  return (
    <section id="contact" className="relative py-12 max-w-2xl mx-auto text-[#211b40]">
      <div className="mb-6 text-center">
        <span className="inline-block mb-3 rounded-full border border-[#211b40] bg-[#ffdf85] px-4 py-1 text-xs font-semibold uppercase tracking-widest text-[#211b40]">
          {text("Contact", "Contacto")}
        </span>
        <h2 className="text-4xl font-bold font-serif">{text("Get in Touch", "Escríbame")}</h2>
        <p className="mt-3 text-[#433e55]">
          {text("Have an idea, question, or just want to say hi? I’d love to hear from you.", "¿Tiene una idea o una pregunta? Me dará gusto leer su mensaje.")}
        </p>
      </div>

      <div className="rounded-3xl border-2 border-[#211b40] bg-[#a9f0e5] p-5 sm:p-8 shadow-[4px_4px_#211b40]">
        {status === "success" ? (
          <div role="status" className="flex flex-col items-center gap-4 py-10 text-center">
            <div className="h-14 w-14 rounded-full bg-emerald-500/15 flex items-center justify-center text-3xl">
              ✓
            </div>
            <p className="text-lg font-semibold text-emerald-900">{text("Message sent!", "¡Mensaje enviado!")}</p>
            <p className="text-sm text-[#433e55]">{text("I’ll get back to you soon.", "Le responderé pronto.")}</p>
            <button
              onClick={() => setStatus("idle")}
              className="mt-2 text-sm text-[#a00045] hover:text-[#211b40] underline underline-offset-4"
            >
              {text("Send another", "Enviar otro mensaje")}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#433e55] uppercase tracking-wide">{text("Name", "Nombre")}</span>
                <input
                  name="name"
                  required
                  placeholder={text("Your name", "Su nombre")}
                  className={field}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#433e55] uppercase tracking-wide">{text("Email", "Correo electrónico")}</span>
                <input
                  name="email"
                  type="email"
                  required
                  placeholder={text("you@example.com", "usted@example.com")}
                  className={field}
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#433e55] uppercase tracking-wide">{text("Message", "Mensaje")}</span>
              <textarea
                name="message"
                required
                rows={5}
                placeholder={text("What’s on your mind?", "¿Qué le gustaría compartir?")}
                className={field}
              />
            </label>

            {status === "error" && (
              <p role="alert" className="text-sm text-red-900 bg-red-50 rounded-lg px-4 py-2.5 border border-red-500/20">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={status === "loading"}
              className="bg-[#bd0052] hover:bg-[#9d0043] w-full rounded-full border-2 border-[#211b40] py-3 text-sm font-semibold text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {status === "loading" ? text("Sending…", "Enviando…") : text("Send message", "Enviar mensaje")}
            </button>
          </form>
        )}
      </div>

      <p className="mt-8 text-center text-xs text-slate-600">
        © {new Date().getFullYear()} Podoi Tech LLC. {text("All rights reserved.", "Todos los derechos reservados.")}
      </p>
    </section>
  );
}

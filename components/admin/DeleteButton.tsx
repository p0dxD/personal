"use client";

export default function DeleteButton({ action }: { action: () => void }) {
  return (
    <form action={action}>
      <button
        type="submit"
        onClick={(e) => {
          if (!window.confirm("¿Eliminar definitivamente esta entrada y su historial en este idioma? No se puede deshacer.")) {
            e.preventDefault();
          }
        }}
        className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/20 transition-colors"
      >
        Eliminar
      </button>
    </form>
  );
}

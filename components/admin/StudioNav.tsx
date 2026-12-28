import Link from "next/link";
import { logout } from "@/app/admin/login/actions";
import { reportSettings } from "@/lib/reports";
import styles from "@/app/admin/studio.module.css";

type Section = "posts" | "new" | "reports";

export default function StudioNav({ current }: { current?: Section }) {
  return (
    <nav className={styles.studioNav} aria-label="Área privada">
      <Link href="/admin" aria-current={current === "posts" ? "page" : undefined}>Publicaciones</Link>
      <Link href="/admin/posts/new" aria-current={current === "new" ? "page" : undefined}>Nueva entrada</Link>
      {reportSettings() && (
        <Link href="/admin/informes" aria-current={current === "reports" ? "page" : undefined}>Informes</Link>
      )}
      <form action={logout}><button type="submit">Salir</button></form>
    </nav>
  );
}

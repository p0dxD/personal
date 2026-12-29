"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import styles from "@/app/admin/studio.module.css";

export type Snapshot = {
  language: "es" | "en";
  section: "blog" | "tutorial";
  title: string;
  slug?: string;
  excerpt: string;
  tags: string;
  content: string;
  cover: string;
};
type Copy = { snapshot: Snapshot; revision: number; time: number };
type Entry = Copy & { id: string; raw: string };
type Props = {
  secret: string;
  scope: string;
  revision: number;
  snapshot: Snapshot;
  restore: (snapshot: Snapshot) => void;
  savedRef: MutableRefObject<() => void>;
};

const encoder = new TextEncoder();
function encode(bytes: Uint8Array) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192)
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}
function decode(text: string) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}
function importKey(key: string) {
  return crypto.subtle.importKey(
    "jwk",
    { kty: "oct", k: key },
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
}

async function encrypt(key: CryptoKey, id: string, value: Copy) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(id) },
    key,
    encoder.encode(JSON.stringify(value)),
  );
  return encode(iv) + "." + encode(new Uint8Array(bytes));
}
async function readCopies(key: CryptoKey, prefix: string) {
  const results: Entry[] = [];
  for (const id of Object.keys(localStorage).filter((id) =>
    id.startsWith(prefix),
  )) {
    const raw = localStorage.getItem(id);
    if (!raw) continue;
    try {
      const [iv, data] = raw.split(".");
      const buffer = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: decode(iv), additionalData: encoder.encode(id) },
        key,
        decode(data),
      );
      const copy: Copy = JSON.parse(new TextDecoder().decode(buffer));
      results.push({ ...copy, raw, id });
    } catch {
      /* Copies made under a different account or key cannot be restored. */
    }
  }
  return results.sort((a, b) => b.time - a.time);
}

export default function LocalRecovery({
  secret,
  scope,
  revision,
  snapshot,
  restore,
  savedRef,
}: Props) {
  const prefix = "podoi:local:v1:" + scope + ":";
  const id = useRef("");
  const original = useRef(snapshot);
  const serial = useRef(0);
  const recovered = useRef<Entry | undefined>(undefined);
  const [copies, setCopies] = useState<Entry[]>([]);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [undo, setUndo] = useState<Snapshot>();
  const snapshotJSON = JSON.stringify(snapshot);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        id.current ||= prefix + crypto.randomUUID();
        const stored = await readCopies(await importKey(secret), prefix);
        if (active)
          setCopies(stored.filter((entry) => entry.id !== id.current));
      } catch {
        if (active) setFailed(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [prefix, secret]);

  useEffect(() => {
    savedRef.current = () => {
      ++serial.current;
      try {
        if (id.current) localStorage.removeItem(id.current);
        const copy = recovered.current;
        if (copy && localStorage.getItem(copy.id) === copy.raw)
          localStorage.removeItem(copy.id);
      } catch {
        /* The server already confirmed the draft. */
      }
    };
  }, [savedRef]);

  useEffect(() => {
    const generation = ++serial.current;
    if (snapshotJSON === JSON.stringify(original.current)) {
      try {
        if (id.current) localStorage.removeItem(id.current);
      } catch {
        /* unavailable */
      }
      void Promise.resolve().then(() => {
        if (generation === serial.current) setStatus("");
      });
      return;
    }
    async function write() {
      try {
        if (!id.current) throw Error();
        const time = Date.now();
        const raw = await encrypt(await importKey(secret), id.current, {
          revision,
          time,
          snapshot: JSON.parse(snapshotJSON),
        });
        if (generation !== serial.current) return;
        localStorage.setItem(id.current, raw);
        setFailed(false);
        setStatus(new Date(time).toLocaleTimeString("es-MX"));
      } catch {
        if (generation === serial.current) setFailed(true);
      }
    }
    void write();
  }, [snapshotJSON, revision, secret]);

  function discard(entry: Entry) {
    try {
      if (localStorage.getItem(entry.id) === entry.raw)
        localStorage.removeItem(entry.id);
      setCopies((list) => list.filter((item) => item.id !== entry.id));
      setConfirm("");
    } catch {
      setFailed(true);
    }
  }

  return (
    <aside className={styles.recovery} aria-label="Recuperación local">
      {failed ? (
        <p role="alert">
          No se pudo guardar la copia en este navegador. Conserve el texto y
          guarde el borrador en Podoi.
        </p>
      ) : (
        <p role="status">
          {status
            ? "Copia guardada en este navegador a las " + status
            : "Guardado automático en este navegador"}
        </p>
      )}
      <small>
        Para continuar en otro dispositivo, elija «Guardar borrador y revisar».
      </small>
      {copies.map((entry) => (
        <details key={entry.id}>
          <summary>
            Copia local · {entry.snapshot.title || "Sin título"} ·{" "}
            {new Date(entry.time).toLocaleString("es-MX")}
          </summary>
          {entry.revision !== revision && (
            <p>
              <b>La revisión de Podoi cambió.</b> Compare los textos antes de
              recuperar esta copia anterior.
            </p>
          )}
          <pre>{entry.snapshot.content}</pre>
          <button
            type="button"
            onClick={() => {
              setUndo(snapshot);
              recovered.current = entry;
              restore(entry.snapshot);
              setCopies((list) => list.filter((item) => item.id !== entry.id));
            }}
          >
            Recuperar copia
          </button>{" "}
          <button
            type="button"
            onClick={() =>
              confirm === entry.id ? discard(entry) : setConfirm(entry.id)
            }
          >
            {confirm === entry.id
              ? "Confirmar eliminación"
              : "Eliminar copia local"}
          </button>
        </details>
      ))}
      {undo && (
        <button
          type="button"
          onClick={() => {
            const copy = recovered.current;
            if (copy) setCopies((list) => [copy, ...list]);
            recovered.current = undefined;
            restore(undo);
            setUndo(undefined);
          }}
        >
          Deshacer recuperación
        </button>
      )}
    </aside>
  );
}

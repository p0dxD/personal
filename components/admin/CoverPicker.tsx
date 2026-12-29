"use client";

import Image from "next/image";
import { useState } from "react";

export default function CoverPicker({ initial, cover, setCover, tutorial, onBusy }: {
  cover: string; setCover: (next:string) => void;
  initial?: string | null; tutorial: boolean; onBusy: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function choose(file: File) {
    setBusy(true);
    onBusy(true);
    setError("");
    try {
      if (!["image/png","image/jpeg","image/webp"].includes(file.type)) throw Error();
      const image = await createImageBitmap(file);
      try {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1440 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw Error();
        ctx.fillStyle = "#fff8eb";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL("image/jpeg", .84);
        if (data.length > 800000 || !data.startsWith("data:image/jpeg;base64,")) throw Error();
        setCover(data);
      } finally { image.close(); }
    } catch {
      setError("No se pudo preparar la imagen. Pruebe con una imagen JPG, PNG o WebP más pequeña. Se conserva la portada anterior.");
    } finally { setBusy(false); onBusy(false); }
  }
  return <fieldset disabled={busy}>
    <legend>Portada</legend>
    <Image unoptimized src={cover || (tutorial ? "/tutorial.webp" : "/bitacora.webp")} width={300} height={200} alt="Vista previa de la portada" style={{height:"auto",maxWidth:"100%"}} />
    <input type="hidden" name="cover" value={cover && cover === initial ? "keep" : cover} />
    <label>Subir portada
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) void choose(file);
      }} />
    </label>
    {busy && <p role="status">Preparando portada…</p>}
    {error && <p role="alert">{error}</p>}
    {cover && <button type="button" onClick={() => {setCover("");setError("");}}>Usar ilustración de la sección</button>}
    <p>Se recomienda una imagen horizontal de 3 × 2. La portada se guarda con el borrador.</p>
  </fieldset>;
}

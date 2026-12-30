"use client";

import Image from "next/image";
import { useState } from "react";

export default function CoverPicker({ title, excerpt, english, initial, cover, setCover, tutorial, onBusy }: {
  title:string; excerpt:string; english:boolean; cover: string; setCover: (next:string) => void;
  initial?: string | null; tutorial: boolean; onBusy: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const src = cover || (tutorial ? "/tutorial.webp" : "/bitacora.webp");
  function design(dark:boolean) {
    const canvas = document.createElement("canvas");
    canvas.width=1200;
    canvas.height=800;
    const ctx=canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle=dark?"#142e42":"#fff1cb";
    ctx.fillRect(0,0,1200,800);
    for(let i=0;i<6;i++){
      ctx.fillStyle=["#ee6252","#ffbb39","#20baa9"][i%3];
      ctx.beginPath();
      ctx.arc(100+i*200,800,98,Math.PI,2*Math.PI);
      ctx.fill();
    }
    ctx.fillStyle=dark?"#fff1cb":"#142e42";
    ctx.font="bold 34px sans-serif";
    ctx.fillText("PODOI    /    "+(tutorial?"TUTORIAL":english?"JOURNAL":"BITÁCORA"),80,110);
    const lines = [""];
    ctx.font="bold 82px Georgia, serif";
    for (const word of title.trim().split(/\s+/)) {
      const i=lines.length-1;
      const next=lines[i] ? lines[i]+" "+word : word;
      if(lines[i] && ctx.measureText(next).width>1020) lines.push(word);
      else lines[i]=next;
    }
    const step=Math.min(98,490/lines.length);
    ctx.font="bold "+Math.floor(step*.84)+"px Georgia, serif";
    lines.forEach((line,i)=>ctx.fillText(line,80,390-(lines.length-1)*step/2+i*step,1040));
    setCover(canvas.toDataURL("image/jpeg",.88));
    setError("");
  }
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
    <legend>{english?"Cover":"Portada"}</legend>
    <p>{english?"Create a cover from the current title. Choose again after changing the title.":"Cree una portada con el título actual. Si lo modifica, vuelva a elegir el diseño."}</p>
    <button type="button" disabled={!title.trim()} onClick={()=>design(false)}>{english?"Sunrise":"Amanecer"}</button>{" "}
    <button type="button" disabled={!title.trim()} onClick={()=>design(true)}>{english?"Nightfall":"Anochecer"}</button>
    <details>
      <summary>{english?"Sharing preview":"Vista previa al compartir"}</summary>
      <article style={{maxWidth:480,overflowWrap:"anywhere",border:"1px solid currentColor",borderRadius:14,overflow:"hidden"}}>
        <Image unoptimized src={src} width={1200} height={630} alt="" style={{display:"block",width:"100%",height:"auto",aspectRatio:"1200/630",objectFit:"contain",background:"#fff8eb"}}/>
        <div style={{padding:16}}><small>joserod.space</small><br/><strong>{title}</strong><p>{excerpt}</p></div>
      </article>
    </details>
    <Image unoptimized src={src} width={300} height={200} alt="Vista previa de la portada" style={{height:"auto",maxWidth:"100%"}} />
    <input type="hidden" name="cover" value={cover && cover === initial ? "keep" : cover} />
    <label>{english?"Upload cover":"Subir portada"}
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) void choose(file);
      }} />
    </label>
    {busy && <p role="status">Preparando portada…</p>}
    {error && <p role="alert">{error}</p>}
    {cover && <button type="button" onClick={() => {setCover("");setError("");}}>{english?"Use section illustration":"Usar ilustración de la sección"}</button>}
    <p>Se recomienda una imagen horizontal de 3 × 2. La portada se guarda con el borrador.</p>
  </fieldset>;
}

"use client";
import Image from "next/image";
import {useRef,useState} from "react";
import {library,addPhoto} from "@/app/admin/media";
import {preparePhoto} from "./preparePhoto";
import css from "./PhotoLibrary.module.css";

type Photo={id:string;description:string};
type Props={es:boolean;cover?:string;onPick:(src:string,alt:string)=>void|Promise<void>};

export default function PhotoLibrary({es,cover,onPick}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const file=useRef<HTMLInputElement>(null);
  const [items,setItems]=useState<Photo[]>([]);
  const [search,setSearch]=useState("");
  const [description,setDescription]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const title=es?"Biblioteca de imágenes":"Image library";
  const label=cover===undefined?title:es?"Elegir portada de la biblioteca":"Choose cover from library";
  const filtered=items.filter(p=>p.description.toLowerCase().includes(search.trim().toLowerCase()));
  async function run(action:()=>Promise<void>){
    setBusy(true);setMessage("");setError("");
    try{await action();}
    catch{setError(es?"No se completó la operación. Revise la sesión o pruebe una imagen más pequeña.":"Could not complete the action. Check your session or try a smaller image.");}
    finally{setBusy(false);}
  }
  function open(){
    setSearch("");setItems([]);setDescription("");
    if(file.current)file.current.value="";
    dialog.current?.showModal();
    void run(async()=>setItems(await library()));
  }
  function upload(current:boolean){
    const selected=file.current?.files?.[0];
    if(!description.trim() || (!current&&!selected)){
      setError(es?"Indique una descripción y elija una imagen.":"Add a description and choose an image.");
      return;
    }
    void run(async()=>{
      const item=await addPhoto(description,current?cover!:await preparePhoto(selected!));
      setItems(list=>[item,...list]);setSearch("");setDescription("");
      if(file.current)file.current.value="";
      setMessage(es?"Guardada. Seleccione la imagen para usarla.":"Saved. Select the image to use it.");
    });
  }
  return <>
    <button type="button" onClick={open}>{label}</button>
    <dialog className={css.library} ref={dialog} aria-label={title}
      onCancel={e=>{if(busy)e.preventDefault();}}
      onKeyDown={e=>{if(e.key==="Enter" && e.target instanceof HTMLInputElement)e.preventDefault();}}>
      <header><h2>{title}</h2><button type="button" disabled={busy} onClick={()=>dialog.current?.close()}>{es?"Cerrar":"Close"}</button></header>
      <p>{es?"La biblioteca es privada. Al publicar, los lectores verán las imágenes que incluya.":"The library is private. Readers will see the images you publish."}</p>
      <fieldset disabled={busy}>
        <label>{es?"Descripción de la foto":"Photo description"}
          <input maxLength={180} value={description} onChange={e=>setDescription(e.target.value)}/>
        </label>
        <label>{es?"Archivo para la biblioteca":"Library file"}
          <input type="file" accept="image/jpeg,image/webp,image/png" ref={file}/>
        </label>
        <button type="button" onClick={()=>upload(false)}>{es?"Guardar imagen":"Save image"}</button>{" "}
        {cover&&<button type="button" onClick={()=>upload(true)}>{es?"Guardar portada actual":"Save current cover"}</button>}
        <hr/>
        <label>{es?"Buscar imágenes":"Search images"}<input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>
        {busy&&<p role="status">{es?"Procesando…":"Working…"}</p>}
        {message&&<p role="status">{message}</p>}
        {error&&<p role="alert">{error}</p>}
        {!busy&&!error&&!filtered.length&&<p>{items.length?(es?"Sin coincidencias.":"No matches."):(es?"Suba su primera imagen.":"Upload your first image.")}</p>}
        <div className={css.grid}>{filtered.map(item=>{
          const src="/media/"+item.id;
          return <button type="button" key={item.id} onClick={()=>void run(async()=>{
            await onPick(src,item.description);
            dialog.current?.close();
          })}>
            <Image unoptimized src={src} width={240} height={160} alt=""/>
            {item.description}
          </button>;
        })}</div>
      </fieldset>
    </dialog>
  </>;
}

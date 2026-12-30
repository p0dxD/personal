"use client";
import PhotoLibrary from "./PhotoLibrary";
import {useLayoutEffect,useRef,useState} from "react";
import {defaultMarkdownParser as parser,defaultMarkdownSerializer as writer,schema} from "prosemirror-markdown";
import {EditorState,type Command} from "prosemirror-state";
import {EditorView} from "prosemirror-view";
import {baseKeymap,setBlockType,toggleMark,wrapIn} from "prosemirror-commands";
import {keymap} from "prosemirror-keymap";
import {history,undo,redo} from "prosemirror-history";
import {wrapInList,splitListItem,liftListItem} from "prosemirror-schema-list";
import "prosemirror-view/style/prosemirror.css";
import styles from "./VisualEditor.module.css";

export default function VisualEditor({content,onChange,es}:{content:string;onChange:(text:string)=>void;es:boolean}){
  const host=useRef<HTMLDivElement>(null);
  const view=useRef<EditorView|null>(null);
  const current=useRef<string|null>(null);
  const [image,setImage]=useState(false);
  const [url,setUrl]=useState("");
  const [alt,setAlt]=useState("");
  const [error,setError]=useState(false);
  const {nodes,marks}=schema;
  const bold=toggleMark(marks.strong),italic=toggleMark(marks.em);
  const controls:[string,Command][]=[
    [es?"Párrafo":"Paragraph",setBlockType(nodes.paragraph)],
    [es?"Subtítulo":"Heading",setBlockType(nodes.heading,{level:2})],
    [es?"Negrita":"Bold",bold],[es?"Cursiva":"Italic",italic],
    [es?"Lista":"List",wrapInList(nodes.bullet_list)],
    [es?"Pasos":"Steps",wrapInList(nodes.ordered_list)],
    [es?"Salir de lista":"Exit list",liftListItem(nodes.list_item)],
    [es?"Cita":"Quote",wrapIn(nodes.blockquote)],
    [es?"Deshacer":"Undo",undo],[es?"Rehacer":"Redo",redo]
  ];
  useLayoutEffect(()=>{
    if(!host.current || current.current===content)return;
    view.current?.destroy();
    current.current=content;
    const editor=new EditorView(host.current,{
      state:EditorState.create({doc:parser.parse(content),plugins:[history(),keymap({
        "Mod-z":undo,"Mod-y":redo,"Mod-Shift-z":redo,"Mod-b":toggleMark(schema.marks.strong),
        "Mod-i":toggleMark(schema.marks.em),Enter:splitListItem(schema.nodes.list_item)
      }),keymap(baseKeymap)]}),
      attributes:{role:"textbox","aria-label":es?"Texto visual":"Visual text","aria-multiline":"true"},
      handlePaste(v,event){
        const text=event.clipboardData?.getData("text/plain");
        if(text)v.dispatch(v.state.tr.insertText(text));
        return true;
      },
      handleDrop:()=>true,
      dispatchTransaction(tr){
        editor.updateState(editor.state.apply(tr));
        if(tr.docChanged){
          const value=writer.serialize(editor.state.doc);
          current.current=value;
          onChange(value);
        }
      }
    });
    view.current=editor;
  },[content,onChange,es]);
  useLayoutEffect(()=>()=>{view.current?.destroy();current.current=null;},[]);
  function insert(){
    const editor=view.current;
    if(!editor)return;
    try{
      const src=new URL(url);
      if(src.protocol!=="https:"||!alt.trim()||src.username||src.password)throw Error();
      editor.dispatch(editor.state.tr.replaceSelectionWith(nodes.image.create({src:src.href,alt:alt.trim()})));
      setImage(false);setUrl("");setAlt("");setError(false);editor.focus();
    }catch{setError(true);}
  }
  return <div className={styles.surface}>
    <div className={styles.bar}>
      {controls.map(([label,command])=><button key={label} type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>{
        const v=view.current;
        if(v){command(v.state,v.dispatch,v);v.focus();}
      }}>{label}</button>)}
      <PhotoLibrary es={es} onPick={(src,alt)=>{
        const v=view.current;
        if(v)v.dispatch(v.state.tr.replaceSelectionWith(nodes.image.create({src,alt})));
      }}/>
      <button type="button" aria-expanded={image} onClick={()=>setImage(!image)}>{es?"Imagen":"Image"}</button>
    </div>
    {image&&<fieldset onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();insert();}}}>
      <legend>{es?"La imagen se cargará desde el sitio indicado.":"The image will load from the specified site."}</legend>
      <label>HTTPS<input value={url} onChange={e=>setUrl(e.target.value)}/></label>
      <label>{es?"Descripción":"Description"}<input value={alt} onChange={e=>setAlt(e.target.value)}/></label>
      {error&&<p role="alert">{es?"Revise la dirección HTTPS y la descripción.":"Check the HTTPS address and description."}</p>}
      <button type="button" onClick={insert}>{es?"Insertar":"Insert"}</button>
    </fieldset>}
    <div ref={host}/>
    <input type="hidden" name="content" value={content}/>
  </div>;
}

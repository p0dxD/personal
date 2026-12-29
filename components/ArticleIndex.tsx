"use client";
import { useEffect, useState } from "react";

export default function ArticleIndex({ headings, es }: { headings: string[]; es: boolean }) {
  const [active,setActive] = useState(0);
  useEffect(() => {
    const nodes = headings.map((_,i) => document.getElementById("section-"+i));
    const update = () => {
      let current = 0;
      nodes.forEach((node,i) => { if (node && node.getBoundingClientRect().top <= innerHeight * .33) current=i; });
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, {passive:true});
    return () => window.removeEventListener("scroll",update);
  },[headings]);
  const title = es ? "En este artículo" : "In this article";
  const links = headings.map((text,i) => <a key={i} href={"#section-"+i}
    aria-current={active === i ? "location" : undefined}
    onClick={event => { const box = event.currentTarget.closest("details"); if (box) box.open=false; }}>{text}</a>);
  return <aside className="story-index" aria-label={title}>
    <div><strong>{title}</strong>{links}</div>
    <details><summary>{title}</summary>{links}</details>
  </aside>;
}

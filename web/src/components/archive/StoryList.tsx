"use client";

import Link from "next/link";
import { useRef } from "react";
import { stories } from "@/content/stories";
import s from "./StoryList.module.css";

/** Spec 048 · every story in one list, so nobody has to swipe to the last one. */
export function StoryList() {
  const dialog = useRef<HTMLDialogElement>(null);
  /** The list itself takes the focus: Safari would draw a ring round its first button also after a touch. */
  const open = () => { dialog.current?.showModal(); dialog.current?.focus(); };
  return (
    <>
      <button type="button" className="pill pill--yellow pill--plain" aria-haspopup="dialog" onClick={open}>Vybrat příběh</button>
      <dialog ref={dialog} tabIndex={-1} className={s.dialog} aria-labelledby="story-list" data-lenis-prevent>
        <p className={s.top}><b id="story-list">Vybrat příběh</b><button type="button" onClick={() => dialog.current?.close()}>Zavřít</button></p>
        <ol className={s.list} style={{ "--rows": stories.length } as React.CSSProperties}>
          {stories.map(({ id, name, where, turns }) => (
            <li key={id} data-ground={turns[0].ground}><Link href={`/pribehy/${id}`} onClick={() => dialog.current?.close()}><b>{name}</b><span>{where}</span></Link></li>
          ))}
        </ol>
      </dialog>
    </>
  );
}

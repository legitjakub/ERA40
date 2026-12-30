"use client";

import { useRef } from "react";
import { Figure, lineup } from "@/components/quiz/Figure";
import { useBeat } from "@/hooks/useBeat";

/** The Erasmák of the quiz looks out of the suitcase and keeps changing; quicker under the pointer. */
export default function QuizFigure({ lively }: { lively: boolean }) {
  const figure = useRef<HTMLDivElement>(null);
  return <Figure ref={figure} pieces={lineup(useBeat(figure, lively ? 420 : 1500))} />;
}

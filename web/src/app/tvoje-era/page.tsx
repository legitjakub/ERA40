import type { Metadata } from "next";
import { NextPage } from "@/components/next/NextPage";
import { PackQuiz } from "@/components/quiz/PackQuiz";

export const metadata: Metadata = {
  title: "Jaký jsi Erasmák?",
  description:
    "Šest krátkých otázek složí tvého dvojníka. Výsledek si stáhneš jako samolepku. Bez registrace a bez ukládání odpovědí.",
};

export default function QuizPage() {
  return (
    <main id="main">
      <PackQuiz />
      <NextPage to="/zapojte-se" />
    </main>
  );
}

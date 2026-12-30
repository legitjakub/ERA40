import type { Metadata } from "next";
import { NextPage } from "@/components/next/NextPage";
import { PackQuiz } from "@/components/quiz/PackQuiz";
import { stories } from "@/content/stories";

export const metadata: Metadata = {
  title: "Jaký jsi Erasmák?",
  description:
    "Šest krátkých otázek složí tvého dvojníka. Výsledek si stáhneš jako samolepku. Bez registrace a bez ukládání odpovědí.",
};

/** The story each type is sent to after the quiz. */
const similar = Object.fromEntries(stories.filter(({ quiz }) => quiz).map(({ id, name, quiz }) => [quiz, { id, name }]));

export default function QuizPage() {
  return (
    <main id="main" data-parts>
      <PackQuiz similar={similar} />
      <NextPage to="/zapojte-se" />
    </main>
  );
}

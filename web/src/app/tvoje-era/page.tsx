import type { Metadata } from "next";
import { ErasmusQuiz } from "@/components/quiz/ErasmusQuiz";

export const metadata: Metadata = {
  title: "Jaký jsi Erasmák?",
  description:
    "Šest krátkých otázek složí tvého papírového dvojníka. Výsledek si stáhneš jako samolepku. Bez registrace a bez ukládání odpovědí.",
};

export default function QuizPage() {
  return (
    <main id="main">
      <ErasmusQuiz />
    </main>
  );
}

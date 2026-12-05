import { redirect } from "next/navigation";

// Gamla adressen – inloggningen finns nu på /logga-in.
export default function AdminLoginRedirect() {
  redirect("/logga-in?som=admin");
}

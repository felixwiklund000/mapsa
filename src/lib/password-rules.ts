// Regler för lösenord – delas av formuläret (webbläsaren) och servern.

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 200;

/** Fel att visa, eller null om lösenordet duger. */
export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Minst ${PASSWORD_MIN} tecken.`;
  if (password.length > PASSWORD_MAX) return `Högst ${PASSWORD_MAX} tecken.`;
  return null;
}

export type PasswordState = { ok?: boolean; error?: string; field?: "losenord" | "upprepa" } | null;

/** Kontroll av ett nytt lösenord (två fält). null = det duger. */
export function newPasswordProblem(password: string, repeat: string): PasswordState {
  const problem = passwordProblem(password);
  if (problem) return { error: problem, field: "losenord" };
  if (password !== repeat) return { error: "Lösenorden är inte likadana.", field: "upprepa" };
  return null;
}

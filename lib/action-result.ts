// What every form action reports back to its form.
export type ActionResult = {
  ok: boolean;
  message: string;
  id?: string; // of what was just saved
  email?: string; // what was typed, so the sign-in forms can keep it
};

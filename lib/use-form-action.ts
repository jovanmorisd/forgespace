import { unstable_rethrow } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import type { ActionResult } from "./action-result";

// Waits for a Server Action. If the connection drops on the way, React would replace the whole page with an error,
// and everything typed would be gone. This turns it into a normal message.
export const reach = (action: Promise<ActionResult>) =>
  action.catch((error): ActionResult => {
    unstable_rethrow(error); // a redirect also arrives as an "error", and Next.js needs it back
    return { ok: false, message: "Couldn't reach ForgeSpace. Check your internet connection and try again." };
  });

// Sends a form to a Server Action, and empties the form only when it worked.
// A plain <form action={...}> is emptied by React even after a problem. Then the user's text is lost, and a key form
// would jump back to the first provider, so the next try could send the key to the wrong company.
// `whenDone` runs only when it worked, for example to close the window the form is in.
export function useFormAction(action: (data: FormData) => Promise<ActionResult>, whenDone?: (result: ActionResult) => void) {
  const [result, setResult] = useState<ActionResult>();
  const [pending, startTransition] = useTransition();

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    startTransition(async () => {
      const result = await reach(action(new FormData(form)));
      startTransition(() => setResult(result)); // after an "await", React needs to be told again
      if (!result.ok) return;
      form.reset();
      whenDone?.(result);
    });
  }

  // "post" is a safety net: if someone submits before this code has loaded, the browser sends the form by itself.
  // Its default way (GET) would put everything typed, even an API key, into the page's address.
  return { result, pending, formProps: { method: "post", onSubmit } as const };
}

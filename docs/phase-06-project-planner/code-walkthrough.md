# Phase 6: Code Walkthrough

Read them in this order. Follow one click on **Make a plan**.

## 1. `app/dashboard/projects/[id]/planner.tsx`: the click

```tsx
sendMessage({ text: notes }, { body: { projectId, keyId: choice.keyId, model: choice.model } });
```
We use `useChat` again, though this isn't a chat: it already handles streaming, Stop and errors. The browser sends only **which**
project. The name and description come from the database, so nobody can plan with someone else's project.

```tsx
onFinish({ isAbort, isDisconnect, isError }) {
  if (isAbort || isDisconnect || isError) return;
  router.replace(…);     // back to the newest plan, if an older one was open
  router.refresh();      // ask the server for the page again: now with the saved plan
}
```

`{plan ? <PlanView plan={plan} /> : children}`: the half-written plan if there is one, otherwise the saved plan. The saved plan is
made on the server (in `page.tsx`) and handed in as `children`, so the planner doesn't need to know anything about it.

## 2. `app/api/plan/route.ts`: the address

1. Check the input (`planInput`).
2. `openKey(keyId)`: who is asking, and with which key? It gives back an error answer or the unlocked key.
3. Load the project. RLS finds only your own, so someone else's simply "doesn't exist".
4. `streamAnswer(…)` does the rest. We only say what's special about a plan: the instructions, and what to do at the end:

```ts
save: async (answer, call) => {
  if (call.status !== "ok") return;                 // half a plan isn't kept
  const read = await readFinishedPlan(answer);
  if ("problem" in read) return read.problem;       // shown to the user
  …insert into plans…
}
```

## 3. `lib/ask-model.ts`: shared with chat

Everything both need: login renewal, unlocking, time limits, no silent retries, logging every call, the second reader that
finishes even if the browser is gone. `app/api/chat/route.ts` became half as long. Its own part is now only about chats.

Look at the type of `access`:
```ts
access: Exclude<Awaited<ReturnType<typeof openKey>>, Response>
```
Inside out: *what `openKey` returns → once it has arrived → but not the error case*. TypeScript works it out, so we never write
the same shape twice.

## 4. `lib/plan-prompt.ts`: what the model reads

`example` is a real `Plan` object, turned into text for the prompt. A test checks that it fits the shape in `plan.ts`. So if you add
a field to one and forget the other, the test fails. The prompt and the check can't drift apart.

## 5. `lib/plan.ts`: from answer to plan

- `planShape`: the forgiving Zod shape (learn.md §5).
- `jsonIn`: starts at the first `{`, and skips thoughts that some models write between `<think>` marks.
- `readUnfinishedPlan`: for showing. Closes open brackets.
- `readFinishedPlan`: for saving. Must be complete, with at least one requirement and one task.

## 6. `app/dashboard/projects/[id]/page.tsx`: the page

Five questions to the database **at the same time** (`Promise.all`), so you wait for the slowest one, not for all of them in a row.

```tsx
key={`${versions.data![0]?.id} ${plan?.id}`}
```
The planner starts over when there's a new plan or you open another one. Without the second part, a plan you stopped would stay on the
screen when you click on an older one. We found that bug by trying it.

`planShape.parse(plan.content)` checks the plan again when it's **read**. If the shape grows in Phase 7, old plans still open.

## 7. `plan-view.tsx`: plain text only

React shows text as text. `<script>` in a plan is just six letters and two brackets. We don't use the Markdown component here,
because the prompt asks for plain text, and less formatting means fewer tricks.

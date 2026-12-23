# Phase 7: Code Walkthrough

Read them in this order. Follow one plan from **Edit** to the board.

## 1. `plan-editor.tsx`: change a copy

```tsx
const [plan, setPlan] = useState(saved);
const change = (changes: Partial<Plan>) => setPlan({ ...plan, ...changes });
```
`Partial<Plan>` means "some of the fields of a plan". So `change({ summary: "…" })` changes one thing and keeps the rest.

**One list component for everything.** Requirements, tools, data, steps and tasks can all be added, removed and moved. `Rows` does that
once. What's *inside* a row is handed in as a function:
```tsx
<Rows rows={plan.milestones} …>
  {(step, changeStep, number) => ( …title and tasks of this step… )}
</Rows>
```
Steps contain tasks, so there's a `Rows` inside a `Rows`. Each level only knows how to change its own part and tells the level above.

`<T extends { title: string }>` is a **generic**: "this works with any kind of thing, as long as it has a title".

**Don't lose work.** Three small things:
- `reach(…)`: when the connection is gone you get a message, and your text stays (see 3).
- `beforeunload`: the browser asks before closing the tab with unsaved changes.
- Cancel asks too, but only if you changed something.

## 2. `actions.ts`: save and approve

```ts
const plan = planShape.safeParse(edited);
if (!hasTasks(plan.data)) return …
…insert({ project_id, workspace_id, content: plan.data })
redirect(`/dashboard/projects/${id.data}?plan=${saved.id}`);
```
- The same `planShape` that checks the AI also checks **you**. A Server Action is a public address: anyone can send anything to it.
- `insert`, not `update`. An edit is a new version without an AI call, and that's how the page knows to write "Edited by you".
- The new address `?plan=…` makes Next.js load the page again. We first tried `#plan-5`. The address changed, but the page kept showing
  the *old* plan, because for `#…` a browser only scrolls.

`approvePlan` is one line of work: `supabase.rpc("approve_plan", …)`. **rpc** calls a function inside the database.

## 3. `lib/use-form-action.ts`: `reach`

```ts
action.catch((error) => {
  unstable_rethrow(error);
  return { ok: false, message: "Couldn't reach ForgeSpace. …" };
});
```
Before, a lost connection replaced the whole page with an error. Now every form in the app shows a message instead. The odd line in the
middle: Next.js does `redirect()` by *throwing* something. If we caught that too, no redirect would work anymore. So we hand it back.

## 4. `board/board.tsx`

`move(id, status)` is the only way to move a task. The buttons call it, and so does dropping a dragged card. Dragging doesn't work with a
keyboard or on most phones, so the buttons aren't a backup. They're the main way, and dragging is the extra.

```tsx
ref={(card) => {
  if (lastMoved.current === task.id && document.activeElement === document.body) card?.focus({ preventScroll: true });
}}
```
In another column, a card is a *new* element. The old one disappears together with the keyboard focus, and someone without a mouse would
start again at the top of the page. This gives the focus back. `useRef` is memory like state, but changing it doesn't draw the page again.

`<p role="status" className="sr-only">` is invisible. Screen readers read it aloud: *"Build the form" is now in Doing.*

## 5. `board/actions.ts`

```ts
const { data, error } = await supabase.from("tasks").update({ status }).eq("id", id).select("id");
if (!data.length) return { ok: false, message: "Your board changed in the meantime. …" };
```
Without `.select("id")` the database says "fine" even if it found nothing to change. With it we get the changed rows back. An empty list
means the task is gone (you approved another plan in a second tab), or it was never yours.

## 6. The migration

**`approve_plan`**: read it from top to bottom, it's the story of approving.
1. Load the plan. RLS applies, so someone else's isn't found.
2. `for update` locks the project. If you click twice, the second click waits.
3. Remember title → status of the current tasks. Delete them.
4. Take the plan's JSON apart into rows (`jsonb_array_elements`) and add them. A known title gets its old status back.

**`limit_rows`**: one function for five tables. The trigger tells it the number and the word. `added` holds the rows that were just
added, so adding 1000 at once is one check, not 1000.

**`count_ai_request`**: one row per user, so the table never grows. New minute? Start at 1. Same minute? Plus 1.

Look at the two different storage numbers: a *request* is refused at 10 MB, but *saving* still works up to 11 MB. Otherwise an answer
could start at 9.99 MB, use your tokens, and then be thrown away.

## 7. `lib/saved-keys.ts`: one door

Every AI request needs an unlocked key, and only `unlockKey` can unlock one. So the limit sits there. Chat, plans, the list of models
and "Test" are all covered, and whoever builds the next AI feature can't forget it. (A brand-new key isn't saved yet, so `addKey` asks for
itself.)

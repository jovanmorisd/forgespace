# Phase 7: Learn

## 1. Human-in-the-loop

An AI can be wrong and sound sure. So there's one rule for everything ForgeSpace will ever do with AI:

> **The AI proposes. A person decides. Only then something changes.**

That's called **human-in-the-loop**. For plans it looks like this:

| Step | Who | What changes |
|---|---|---|
| Make a plan | AI | A proposal is saved. Your board doesn't change |
| Edit | you | A new version. The AI's version stays |
| **Approve** | you | Now the tasks go on your board |

The approve button isn't decoration. There is no path in the code from "the AI answered" to "the board changed" without that click.

## 2. React state: the page's memory

A normal variable is forgotten when React draws the page again. **State** is remembered:
```tsx
const [plan, setPlan] = useState(saved);   // start with the saved plan
```
- `plan` is the value now.
- `setPlan(…)` stores a new value **and** makes React draw again.

The editor is one big idea: *the whole plan is one piece of state*. Every field shows a part of it and changes a part of it:
```tsx
<input value={plan.summary} onChange={(e) => setPlan({ ...plan, summary: e.target.value })} />
```
You type a letter → `onChange` → new plan → React draws → the field shows the new letter. That's called a **controlled input**.

## 3. Change a copy, never the original

React compares old and new to decide whether to draw. If you change the old object, both are the same, and nothing happens:
```js
plan.summary = "New";                  // ✗ React doesn't notice
setPlan({ ...plan, summary: "New" });  // ✓ a new object: everything from before, one thing different
```
`...plan` means "copy everything from plan in here". For lists there are functions that give back a **new** list:
```js
rows.with(2, newRow)          // replace number 2
rows.toSpliced(2, 1)          // remove one at position 2
[...rows, newRow]             // add at the end
rows.toSpliced(from, 1).toSpliced(to, 0, rows[from])   // move: take out, put in elsewhere
```
(Positions start at 0.)

This gives us **Cancel** for free. The original was never touched.

## 4. Showing it before it's true: `useOptimistic`

Moving a card asks the server, and that takes a moment. Waiting feels slow. So we show the move **right away** and hope for the best:
```tsx
const [tasks, showMove] = useOptimistic(saved, (tasks, moved) => …);

startMove(async () => {
  showMove({ id, status });            // on screen now
  await moveTask(id, status);          // the server saves it
});
```
When the action ends, React shows the real data again. If it worked, nothing seems to happen. If it failed, the card **jumps back by
itself**, and we show a message. We didn't write any "undo" code.

Use this only when failing is rare and harmless. Never for "Your payment went through!".

## 5. A function inside the database

Approving means: read the plan, remember what was done, remove the old tasks, add the new ones. What if the server crashes in the
middle? Then your board would be empty.

So these steps are one function *in the database*, `approve_plan`. A function call is **all or nothing** (a **transaction**): either
every step happened, or none did.

## 6. Whose rights does it use?

| | `security invoker` (normal) | `security definer` |
|---|---|---|
| Runs with the rights of | the person who calls it | the one who wrote it |
| RLS applies | yes | no |
| Ours | `approve_plan` | the limits |

`approve_plan` needs nothing special, so it gets nothing special: someone else's plan simply isn't found. The request counter **must** be
`definer`: it writes to a table that users can't touch. If you could write to it yourself, you'd just set it back to 0.

Rule: use `definer` only when it can't work without it, and check inside *who* is calling (`auth.uid()`).

## 7. Triggers: rules that always run

A **trigger** is a function the database runs by itself when something happens:
```sql
create trigger limit_projects after insert on public.projects … execute function private.limit_rows('50', 'projects');
```
"After something is added to projects: count. More than 50? Raise an error." An error undoes the adding.

## 8. Why the limits live in the database

You might expect this in our code: `if (projects.length >= 50) return "Too many"`. But the address of the database is public (it has
to be, your browser uses it for signing in), and every user has a valid login. Somebody could skip our website and talk to the database directly.
**A rule in the website can be walked around. A rule in the database can't.**

It also solves a second problem. Two requests at the same moment both count "19 so far, one more is fine", and then there are 21.
That's a **race condition**. The counter does counting and adding in *one* step, so the second request has to wait for the first:
```sql
insert … on conflict (user_id) do update set in_minute = in_minute + 1 returning *
```
We tried it: 8 requests at once with 3 left → exactly 3 got through.

## 9. Fail closed

What if the counter itself is broken? There are two choices:
- **Fail open**: "can't count, so let everyone in". Comfortable, and the limit is worthless as soon as someone breaks the counter.
- **Fail closed**: "can't count, so nobody gets in".

For safety rules, choose *closed*. The price: if you forget the migration on prod, AI features stop there. That's why the order in the
README matters.

## 10. What limits can't do

Someone with ten Google accounts gets ten times the limit. Our limits stop accidents and lazy abuse, not a determined attacker. What
protects your money is something else: **there's no credit card anywhere**. In the worst case ForgeSpace is paused for up to 30 days. It
never costs anything.

# Phase 6: Learn

## 1. Text for people, data for programs

In chat, the answer is **text**: you read it and you're done. A plan is different. The page wants to put requirements in one list
and tasks in another, and in Phase 7 you'll tick off single tasks. For that a program must know *which part is what*.
That's called **structured output**: an answer in a fixed form.

## 2. JSON: the form

**JSON** is a way to write data as text. It looks almost like JavaScript:
```json
{
  "summary": "An app to share recipes.",
  "requirements": [
    { "title": "Save a recipe", "priority": "must" }
  ]
}
```
- `{ }` is an **object**: names with values.
- `[ ]` is a **list** (array).
- Names and text always stand in `"double quotes"`.

```js
const plan = JSON.parse(text);         // text → data
plan.requirements[0].title;            // "Save a recipe"
JSON.stringify(plan);                  // data → text
```
JSON is strict. One missing bracket and `JSON.parse` refuses everything.

## 3. Writing a prompt that works

A **prompt** is what we tell the model. There are two parts:
- **Instructions** (also called system prompt): who you are, what the rules are. The same every time.
- **The request**: this project's name, description and notes.

What makes ours (`lib/plan-prompt.ts`) work:

| Rule | Example from our prompt |
|---|---|
| **Show, don't describe** | We paste a filled-in example of the JSON |
| **Give numbers** | "Write 5 to 12 requirements", not "write some requirements" |
| **Say what's allowed** | "`size` is small, medium or large", and what each one means |
| **Name the mistake you fear** | "not general advice like 'write good code'" |
| **Say what to do when unsure** | "choose the simplest option and say so" |

## 4. Two ways to get structured answers

| | Ask in words | Schema mode |
|---|---|---|
| How | "Answer with JSON in this form: …" | The provider *forces* the model into the form |
| Works with | every model and server | only some |
| Broken answers | sometimes | almost never |

We ask in words. For custom servers (FreeLLMAPI, Groq, …) our SDK doesn't even send the form along, only
"answer in JSON". One way that works everywhere beats three ways to maintain. The price: we have to check the answer well.

## 5. Never trust the form either

Phase 5 taught: the *text* of an answer is untrusted. The same goes for its *form*. Models write "Here is your plan:" first, use
`"MUST"` instead of `"must"`, forget a field, or stop in the middle. Our rule:

> **Forgive small things, refuse broken things.**

| The model sends | We |
|---|---|
| Words or ``` marks around the JSON | cut them off |
| `"MUST"`, or a made-up size `"XL"` | understand it, or use the middle value |
| A requirement without a title | leave that one out |
| No tasks at all, or half a plan | save nothing and say why |

Zod does the work. `.catch(…)` means "if this is wrong, use that instead":
```ts
z.string().toLowerCase().pipe(z.enum(["must", "should", "could"])).catch("should")
```
Read it from left to right: it must be text → make it lowercase → it must be one of three words → otherwise "should".

## 6. Showing a plan that isn't finished

While the model writes, we only have half the JSON, and `JSON.parse` refuses half. The trick: **close what's still open.**
```
{"summary": "An app to sha        ← arrived so far
{"summary": "An app to sha"}      ← with the text and the bracket closed: valid!
```
`parsePartialJson` from the AI SDK does this for every piece that arrives. That's why you see the plan grow.

But only for *showing*. Before **saving**, the plan must be complete without any repair. Otherwise a plan cut off after task 3
would look finished.

## 7. JavaScript from this phase

**Taking things out of an object** (destructuring):
```js
const { projectId, model } = input;          // instead of input.projectId, input.model
```

**`?.` and `??`**: careful steps through data that may be missing:
```js
plan?.summary            // plan missing? then undefined, instead of a crash
lastModel ?? ""          // nothing there? then use ""
```

**`flatMap`**: go through a list and hand back zero, one or more things for each. Good for "convert, and drop the bad ones":
```js
[1, "x", 3].flatMap((n) => (typeof n === "number" ? [n * 2] : []));   // [2, 6]
```

**The late answer problem.** Pieces arrive quickly and each one starts a calculation. If an old one finishes last, it would
overwrite the new one. So each calculation remembers whether it's outdated:
```js
useEffect(() => {
  let isOld = false;
  readUnfinishedPlan(text).then((plan) => { if (!isOld) setRead(plan); });
  return () => { isOld = true; };       // React calls this when the next piece arrives
}, [text]);
```

## 8. React: starting over with `key`

A component remembers things: what you typed, the half-written plan. When a new plan is saved, we want all that gone.
```tsx
<Planner key={newestPlanId} />
```
When `key` changes, React throws the old component away and makes a fresh one. One word instead of five "reset" lines.

## 9. Moving code without breaking it

The planner needed what chat already had: unlock the key, stream, log. Copying would mean fixing every future bug twice. So we
moved it to `lib/ask-model.ts` and let both use it. That's **refactoring**: changing where code lives, not what it does.

How do you know nothing broke? **Run the old tests again.** All of Phase 5's chat tests gave the same results after the move.

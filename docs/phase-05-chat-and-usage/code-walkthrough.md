# Phase 5: Code Walkthrough

Read them in this order. Each one builds on the one before.

## 1. `app/api/chat/route.ts`: the whole story in one file

```ts
export async function POST(request: Request) {
```
A **Route Handler**: an address (`/api/chat`) that answers with data instead of a page. Streaming needs this; a Server Action can't
send an answer piece by piece to the chat component.

1. **Check the input** (`chatInput`, Zod). Anything extra the browser sends, like a fake history, is dropped.
2. **Who is asking?** `currentUser()` instead of `requireUser()`: a program can't follow a redirect to the home page, so we answer "401, you're signed out".
3. **Renew the login if it expires soon.** We save at the end, maybe minutes later. By then cookies can't be changed anymore.
4. **Unlock the key, load the history.** RLS makes sure both belong to you.
5. **`streamText`** calls the provider:
   ```ts
   abortSignal: request.signal,   // Stop travels on to the provider
   maxRetries: 0,                 // no silent repeats on free plans
   onError: () => {},             // the default would log the whole conversation
   ```
6. **`recordAnswer`** takes notes while the pieces pass through.
7. **Two readers.** One copy goes to the browser. `consumeStream` reads the second copy to the end, and `after()` keeps the server
   awake for it. So the answer is saved even if the browser has gone.

## 2. `lib/record-answer.ts`

The generator from learn.md §4 and §5. Look for these three lines:
```ts
status = wasStopped() ? "stopped" : "failed";   // who hung up: you or the network?
const problem = await save(call, text);          // always reached
if (problem) yield { type: "error", … };         // saving failed: say so, don't pretend
```

## 3. `lib/language-model.ts`

```ts
const settings = { apiKey: key, fetch: guardedFetch };
```
Every provider gets the user's key and **our** `fetch`. That's why Phase 4 built the guard to work exactly like `fetch`.

## 4. `lib/list-models.ts`

Each provider answers in its own shape, so Zod checks it first. Google says which models can chat. The others don't, so we leave out names
like `whisper` (speech) or `embedding` (search). You can always type a name that isn't in the list.

## 5. `lib/explain-ai-error.ts`

Turns a status code into advice, then adds the provider's own words, which often say exactly what's wrong:
```ts
error.message.replaceAll(key, "…")   // some providers repeat the key in their error
```

## 6. `app/dashboard/chat/[id]/conversation.tsx`

- **`useChat`** (from the AI SDK) keeps the list of messages and adds each piece as it arrives.
- **`prepareSendMessagesRequest`**: we send only the last message.
- **`onFinish`**: no answer? Then take the question out of the list and put it back into the text box.
- **`useModelList`**: loads the models when you change the key. If you switch twice quickly, the first list may arrive last; `isOld` makes sure
  it's ignored.
- **`useFollowNewText`**: scrolls along only if you're already at the bottom.
- `<datalist>` is a plain HTML feature: a text box with suggestions. It can search 500 models without any package.

## 7. `components/markdown.tsx`

`disableParsingRawHTML` shows HTML as text. The `img` override replaces pictures with their description. `optimizeForStreaming` hides
half-written formatting (`**bol`) until it's complete.

## 8. `app/dashboard/chat/actions.ts`

`newChat` doesn't save anything. It only invents a random address and sends you there. The chat is stored together with its first answer, so
there are never empty chats in your list.

## 9. Small changes elsewhere

- `lib/saved-keys.ts`: "load and unlock a key" was needed in three places, so it moved into one function.
- `lib/guarded-fetch.ts`: refuses more than 10 MB per answer.
- `supabase/tests/rls_isolation.sql`: Bob now also attacks chats, messages and the usage log.

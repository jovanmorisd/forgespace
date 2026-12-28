# Phase 15: Learn

## 1. Asking another website for data

GitHub has pages for people, and it has addresses for programs. Such an address is called an **API**. Open this one in your browser:

https://api.github.com/repos/jovanmorisd/forgespace/git/trees/HEAD?recursive=1

You see no design, only data. It's **JSON**, which you know from the plans. In JavaScript you get it like this:

```js
const response = await fetch("https://api.github.com/repos/jovanmorisd/forgespace/git/trees/HEAD?recursive=1");
const data = await response.json();
console.log(data.tree.length);   // how many files and folders
```
Try it: press `F12` on any page of github.com or on localhost, open **Console**, and paste it.

`await` means: wait here until the answer has arrived. `fetch` doesn't complain when GitHub says "I don't know this project". It only fails without internet. So we always look at `response.ok` and `response.status`:

| Status | Meaning |
|---|---|
| 200 | Here you are |
| 404 | I can't find that (or it's private: GitHub doesn't tell you which) |
| 403 or 429 | You asked too often |

## 2. Who may talk to whom

Two locks have to be open before our page may read from GitHub:

- **GitHub's lock (CORS):** the other website says who may read its answers. GitHub's API says `Access-Control-Allow-Origin: *`, which means everybody.
- **Our lock (CSP):** we tell the browser which addresses our own pages may contact at all. Before this phase it was only our own server. Now two addresses of GitHub are on the list too, in `next.config.ts`.

Why two? The first protects GitHub. The second protects you: if somebody ever got a bad script into our page, the browser would hardly let it send your data anywhere.

## 3. A version that never changes: the commit

Every time you commit, git gives that state of your code a long name, like `1d3dd72…`. It's calculated from the content. Other content means another name.

GitHub sends this name along with the list of files. We use it for every file we open. So the list and the files always belong together, even if you push something new while the page is open. In step 3 this matters even more: "line 17"
is only true for one version.

## 4. A function that calls itself: recursion

A folder can have folders in it, and those have folders again. Nobody knows how deep it goes. So `Tree` shows one folder, and for each folder inside it uses **itself**:

```tsx
function Tree({ folder }) {
  return (
    <ul>
      {[...folder.folders].map(([name, inside]) => (
        <li key={name}>{name} <Tree folder={inside} /></li>
      ))}
    </ul>
  );
}
```
It stops by itself: a folder without folders calls nobody. Forget that, and it runs forever.

## 5. `Map` and `Set`

- A **`Map`** is a list of pairs: name → thing. `folders.get("app")` finds it at once.
- A **`Set`** is a bag where everything is in only once. `open.has("app")` tells you whether that folder is open.

React only notices a *new* set. That's why we write `setOpen(new Set([...open, path]))` and never change the old one.

## 6. Finding things in text: regular expressions

How does the page know what a comment is? With patterns:

```js
/\/\/.*/          // two slashes, and then anything until the end of the line
/"[^"]*"/         // a quote, then anything except a quote, then a quote
/\b(const|let)\b/ // the word const or let, but not "constant"
```
`lib/paint-code.ts` has a few of these for each group of languages. It doesn't understand the code. It only knows what comments, texts and keywords look like. That's enough for colours.

**Patterns can be dangerous.** Imagine a file with 100,000 quotes and none of them is closed. At each quote the computer searches the whole rest of the file, finds nothing, and starts again at the next one. That's billions of steps, and
the page freezes. Our test found exactly that. Now a text in quotes may be at most 1000 letters long, and the search gives up after that.

## 7. The address remembers

Which file is open? We could keep that in React's state. But then refreshing forgets it. So it stands in the address:

```
/dashboard/projects/…/code?file=lib/crypto.ts
```
`window.history.pushState` changes the address without loading a new page, and `useSearchParams` reads it. We get three things for free: refreshing, the Back button, and bookmarks.

## 8. Answers that come too late

You click file A, and right after that file B. If A is slow, its answer arrives after B's. Without care you'd see A under the name of B. So each effect cleans up after itself:

```tsx
useEffect(() => {
  let isOld = false;
  readFile(path).then((text) => { if (!isOld) setText(text); });
  return () => { isOld = true; };   // runs when you open another file
}, [path]);
```
The answer still arrives, but nobody listens anymore.

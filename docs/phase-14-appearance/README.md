# Phase 14: Appearance

**Goal:** the signed-in pages get a living background, and everybody chooses their own.

## What was built

Press the round button at the top right, then **Appearance**. There are seven backgrounds:

| Name | Dark | Light | What it does |
|---|---|---|---|
| **Forge** (at the start) | Black stone with molten metal in the cracks | White porcelain mended with gold | The cracks get hot where your mouse was |
| **Valley** | Mountains under northern lights | An early morning in the snow | One cabin for every project, up to eight. Smoke rises from the chimneys |
| **Pond** | Koi at night | Koi in clear water | One fish for every project, up to twelve. Click the water, and they come |
| **City** | The city from the home page | the same in white | It grows out of the ground once |
| **Planets** | The brass machine from the home page | the same | The planets turn |
| **Blueprint** | White lines on blue | Blue lines on paper | The lines draw themselves once |
| **Plain** | No background | No background | For people who like it quiet |

Good to know:

- Every click counts at once. There's no Save button.
- **Let it move** switches all movement off. If your computer asks for less motion, it's off from the start.
- The background moves on your projects page only. Behind plans, chats, documents and keys it stands still and is very faint, so you can read and write in peace.
- Your choice is saved in this browser, like light and dark. On your phone you choose again.
- Without a graphics chip you see a drawing or a picture instead.

No new packages, no migration, no new secrets, nothing to set up. It costs nothing: your own graphics chip does all the drawing.

---

## Try it

```powershell
npm run dev
```
Open http://localhost:3000, sign in, and:
1. Move the mouse over the cracks. Click between them.
2. Round button → **Appearance** → try all seven. Switch between light and dark too.
3. Choose **Valley** and make a new project. A cabin appears.
4. Choose **Pond** and click the water.
5. Open a project, the chat and your AI keys. Can you read everything easily?
6. Switch **Let it move** off. Reload the page. It's still off.

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| Blueprint lines, although you chose Forge, Valley or Pond | The browser can't use the graphics chip | Switch on "graphics acceleration" in the settings of your browser |
| Nothing moves | "Let it move" is off, or you didn't touch anything for two minutes | Appearance → Let it move, or move the mouse |
| It looks less sharp than on another computer | Drawing was too slow, so ForgeSpace draws fewer points | Nothing to do. **Plain** is the lightest one |
| Your choice is gone | You deleted the browser's data, or it's a private window | Choose again |

## Checklist

- [x] `npm run lint`, `npm test` (162 tests), `npm run test:browser` (17 tests) and `npm run build` pass
- [x] All seven looked at in dark, light and on a phone's size, on the projects page and on a project
- [x] The words on every background measured: the contrast is at least 4.5 to 1
- [x] Speed measured: the page doesn't get slower
- [ ] Tried on a real phone
- [x] Owner: looked at it on localhost
- [x] Live after the push
- [ ] Owner: tried it on the live site, signed in

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | How a picture is made from numbers, how a browser remembers things, and how React listens to something outside |
| [code-walkthrough.md](code-walkthrough.md) | Every new file, piece by piece |
| [design.md](design.md) | Why it moves on one page only, and what happens when something doesn't work |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |

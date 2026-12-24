# Phase 14: Learn

## 1. A picture made of numbers: shaders

A normal drawing program says: "Draw a circle here, then a line there." A **shader** works the other way round. It's a small program that gets one question:

> You are the point at x = 300, y = 120. What colour are you?

The graphics chip asks this question for **every point of the screen**, a million times, and it asks thousands of points at the same moment. That's why it's so fast.

The smallest one, painting a sunset:

```glsl
void main() {
  float height = gl_FragCoord.y / size.y;          // 0 at the bottom, 1 at the top
  color = vec4(1.0, height, height, 1.0);          // red, green, blue, not see-through
}
```
At the bottom it's red, and further up green and blue join in until it's white. Nobody drew anything. It's only arithmetic.

This language is called **GLSL**. It looks like JavaScript with types: `float` is a number with a point, `vec2` are two numbers, `vec4` are four.

Play with it: open https://www.shadertoy.com, press **New**, and change a number.

## 2. Random, but always the same

Stone, clouds and mountains look random. But the shader runs again 50 times a second. With real chance, everything would flicker like an old TV.

So we need numbers that *look* random and are always the same for the same place. That's what `hash` does: it takes x and y, multiplies them with strange numbers and keeps what stands after the point.

- `noise`: a random height for each corner of a grid, with smooth hills in between.
- `fbm`: big hills, with smaller hills on them, with even smaller ones on those. Five times. That already looks like a cloud.

**The cracks in Forge:** put one random point in each square of a grid. Every place belongs to its nearest point. Where two points are equally near, there's a border. These borders are the cracks. Giraffes and dry mud
look like that for the same reason. It's called a **Voronoi** pattern.

## 3. What the browser remembers: `localStorage`

Each website gets a small notebook in your browser:

```js
localStorage.setItem("backdrop", "pond");
localStorage.getItem("backdrop");     // "pond", also tomorrow
```
Try it: press `F12`, open **Console**, and type the second line on the dashboard.

Our server never sees it. That's why your phone doesn't know what you chose on the laptop. For a background that's fine. For your projects it wouldn't be, so they're in the database.

**Never trust what you read there.** Anybody can write anything into their own notebook, and an old version of our app may have left something. So we compare it with our list, and if it isn't there we take Forge.

## 4. Before the first paint

If React set the background, you'd see the wrong one for a moment: first the page is painted, then our JavaScript arrives. That's why a very small script stands at the top of the page. It runs before anything
is painted, and writes your choice on the outermost tag:

```html
<html data-theme="dark" data-backdrop="pond" data-moves="yes">
```
`data-…` is a place for your own notes on a tag. CSS and JavaScript can both read it. That's how the welcome moves down on a phone when you choose City, without any React:

```css
[data-backdrop="city"] .welcome { padding-top: 18rem; }
```

## 5. React and things outside React

React only notices changes in its own state. But the note on `<html>` isn't state. For things like this React has `useSyncExternalStore`. A long name for two simple questions:

```tsx
const look = useSyncExternalStore(
  watch,                                            // how do I notice a change?
  () => document.documentElement.dataset.backdrop,  // what's the value now?
  () => undefined,                                  // and on the server, where there's no page?
);
```
So the background doesn't have to know the Appearance window, and the window doesn't have to know the background. Both only look at the same note.

## 6. An effect that shouldn't start again

The scene starts in an effect. While starting, it wants to know: "Should I stand still?" Normally everything you read in an effect goes into its list, and then the effect runs again when it changes. We'd build the
whole scene again each time you switch the movement off.

`useEffectEvent` is made for this. It always knows the newest value, and doesn't start the effect again:

```tsx
const startsStill = useEffectEvent(() => isPaused);
useEffect(() => { … startsStill() … }, [name]);     // only another scene starts it again
```

## 7. How a fish swims

A koi has a backbone with 14 points. Only the first one decides where to go. Each other point is pulled behind the one in front of it, like the wagons of a train. The rest comes by itself: when the head turns, the
body follows in a curve.

The head follows two simple rules: *swim to your goal* and *don't come too close to the others*. A click in the water puts a new goal there for five seconds. Swarms in films are made with the same idea.

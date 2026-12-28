import { createElement as h, Suspense, use } from "react";
import { prerenderToNodeStream } from "react-dom/static";

const DEPTH = Number(process.env.DEPTH ?? 60);
const HOLES = Number(process.env.HOLES ?? 40);
const PAGES = Number(process.env.PAGES ?? 50);

// DEPTH different components around HOLES Suspense boundaries that never resolve.
const layers = Array.from({ length: DEPTH }, (_, i) => {
  const layer = { [`Layer${i}`]: ({ children }) => h("div", null, children) };
  return layer[`Layer${i}`];
});
const never = new Promise(() => {});
const Waiting = () => use(never);
const holes = Array.from({ length: HOLES }, (_, i) => h(Suspense, { fallback: "…", key: i }, h(Waiting)));
const page = layers.reduceRight((children, Layer) => h(Layer, null, children), h("main", null, holes));

async function prerenderPages(readStack) {
  let stacks = 0;
  const start = performance.now();
  for (let i = 0; i < PAGES; i++) {
    const controller = new AbortController();
    const result = prerenderToNodeStream(page, {
      onError(_, info) {
        if (readStack && info.componentStack) stacks++;
      },
      signal: controller.signal,
    });
    setTimeout(() => controller.abort(new Error("time is up")));
    await result;
  }
  return { ms: performance.now() - start, stacks };
}

await prerenderPages(true);
const without = await prerenderPages(false);
const withStacks = await prerenderPages(true);
console.log(`NODE_ENV=${process.env.NODE_ENV}, ${PAGES} pages, ${HOLES} unfinished boundaries each, ${DEPTH} components above them`);
console.log(`  onError ignores componentStack: ${without.ms.toFixed(0)} ms`);
console.log(`  onError reads componentStack:   ${withStacks.ms.toFixed(0)} ms (${withStacks.stacks} stacks)`);

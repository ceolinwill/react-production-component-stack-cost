# React rebuilds every component stack frame in production

When a prerender is aborted, `onError` runs once for each Suspense boundary that didn't finish. Reading `errorInfo.componentStack` there is about 35 times slower in production than in development.

## Reproduction

```sh
npm install
npm run production
npm run development
```

```
NODE_ENV=production, 50 pages, 40 unfinished boundaries each, 60 components above them
  onError ignores componentStack: 116 ms
  onError reads componentStack:   13488 ms (2000 stacks)
NODE_ENV=development, 50 pages, 40 unfinished boundaries each, 60 components above them
  onError ignores componentStack: 442 ms
  onError reads componentStack:   390 ms (2000 stacks)
```

`DEPTH`, `HOLES` and `PAGES` change the size of the tree.

## Expected

Production is no slower than development.

## Actual

`describeNativeComponentFrame` in [`ReactComponentStackFrame.js`](https://github.com/facebook/react/blob/main/packages/shared/ReactComponentStackFrame.js) calls the component and compares two error stacks to find its frame. Development keeps the result for each function in `componentFrameCache`. Production has no cache, so the same 60 components are worked out again for each of the 2,000 stacks.

## Environment

React and React DOM 19.3.1, and the same on 19.3.0-canary-0572957b-20261221. Node.js 24.22.0, macOS.

Reported in https://github.com/react/react/issues/38981

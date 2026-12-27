import { pick } from "./banqiAI";
self.onmessage = ({ data }) =>
  self.postMessage(pick(data.p, data.j, Math.random, performance.now() + 1500));

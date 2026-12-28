import { choose } from "./ai";
self.onmessage = ({ data }) => self.postMessage(choose(data.match, data.level));

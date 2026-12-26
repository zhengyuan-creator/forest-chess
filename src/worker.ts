import { pick } from "./ai";
self.onmessage = ({ data }) => self.postMessage(pick(data.p, data.j));

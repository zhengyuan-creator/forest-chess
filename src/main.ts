import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import Gem from "./Gem.vue";
import "./style.css";
createApp(App).use(createPinia()).component("Gem", Gem).mount("#app");
import "./v2.css";

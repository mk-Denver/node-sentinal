import "./style.css";
import { mountApp } from "./app/app";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Missing #app root");
}

mountApp(app);

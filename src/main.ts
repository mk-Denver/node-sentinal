import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Missing #app root");
}

app.innerHTML = `
  <main class="boot">
    <h1>Node Defense</h1>
    <p>Scaffold is in place. The playable loop lands in the next commit.</p>
  </main>
`;

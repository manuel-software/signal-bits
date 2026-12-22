// Visualiser: the client's message travels to the server one signal at a time.
import { deliver, encode, Server, type Pulse } from "./signalbits";

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const msgIn = $<HTMLInputElement>("#msg"), ackIn = $<HTMLInputElement>("#ack"), speed = $<HTMLInputElement>("#speed");
const sendBtn = $<HTMLButtonElement>("[data-send]"), wire = $("[data-wire]"), out = $("[data-out]"), stat = $("[data-stat]");
const cBits = $("[data-client-bits]"), sBits = $("[data-server-bits]"), cByte = $("[data-client-byte]"), sByte = $("[data-server-byte]"), partial = $("[data-partial]");

let queue: (Pulse & { lost: boolean })[] = [], i = 0, server = new Server(), playing = false, sent = 0, lost = 0;

function cells(el: HTMLElement) {
  el.replaceChildren(...Array.from({ length: 8 }, () => { const s = document.createElement("span"); s.className = "bit"; return s; }));
}
cells(cBits); cells(sBits);

const show = (b: number) => (b === 0 ? "NUL" : b < 128 ? JSON.stringify(String.fromCharCode(b)) : `0x${b.toString(16)}`);

function paintClient(p?: Pulse) {
  [...cBits.children].forEach((el, k) => {
    const on = p ? (p.byte >> (7 - k)) & 1 : 0;
    el.textContent = p ? String(on) : "";
    el.className = "bit" + (p && k === p.bitIndex ? " now" : "") + (p && k < p.bitIndex ? " done" : "");
  });
  cByte.textContent = p ? `byte ${p.byteIndex + 1}/${queue.length / 8} · ${show(p.byte)} · ${p.byte.toString(2).padStart(8, "0")}` : "idle";
}
function paintServer() {
  [...sBits.children].forEach((el, k) => {
    const filled = k >= 8 - server.bits;
    el.textContent = filled ? String((server.c >> (7 - k)) & 1) : "";
    el.className = "bit" + (filled ? " done" : "");
  });
  sByte.textContent = `${server.bits}/8 bits · c = ${server.c}`;
  partial.textContent = server.partial;
}

function pulse(p: Pulse & { lost: boolean }) {
  const chip = document.createElement("span");
  chip.className = `sig ${p.sig === "SIGUSR2" ? "one" : "zero"}${p.lost ? " lost" : ""}`;
  chip.textContent = `${p.sig} · ${p.bit}`;
  wire.append(chip);
  const ms = Math.max(120, 900 / 2 ** (Number(speed.value) / 2));
  chip.animate([{ left: "0%", opacity: 1 }, { left: p.lost ? "55%" : "100%", opacity: p.lost ? 0 : 1 }], { duration: ms, easing: "ease-in-out" }).finished.then(() => chip.remove());
  if (!ackIn.checked || p.lost) return;
  const ack = document.createElement("span");
  const last = p.byte === 0 && p.bitIndex === 7;
  ack.className = "sig ack";
  ack.textContent = last ? "ACK SIGUSR2 · done" : "ACK SIGUSR1";
  wire.append(ack);
  ack.animate([{ left: "100%", opacity: 0 }, { left: "100%", opacity: 1, offset: 0.5 }, { left: "0%", opacity: 1 }], { duration: ms, easing: "ease-in-out" }).finished.then(() => ack.remove());
}

function step() {
  if (i >= queue.length) return false;
  const p = queue[i++];
  sent++;
  paintClient(p);
  pulse(p);
  if (p.lost) lost++;
  else {
    const r = server.handle(p.sig);
    if (r.line !== undefined) {
      const li = document.createElement("div"); li.textContent = r.line; li.className = "line";
      out.append(li); out.scrollTop = out.scrollHeight;
    }
  }
  paintServer();
  stat.textContent = `${sent} signals sent · ${lost} lost`;
  stat.dataset.done = String(i >= queue.length);
  return true;
}

let last = 0, carry = 0;
function frame(t: number) {
  if (playing) {
    carry += ((t - (last || t)) / 1000) * 2 ** (Number(speed.value) / 2);
    while (carry >= 1 && playing) { carry--; if (!step()) { playing = false; sendBtn.disabled = false; } }
  }
  last = t;
  requestAnimationFrame(frame);
}

function send() {
  queue = deliver(encode(msgIn.value), ackIn.checked, 0.35);
  i = 0; sent = 0; lost = 0; server = new Server(); playing = true; carry = 1; sendBtn.disabled = true;
  history.replaceState(null, "", "#" + new URLSearchParams({ m: msgIn.value, ack: ackIn.checked ? "1" : "0" }));
}
$<HTMLFormElement>("#send").addEventListener("submit", (e) => { e.preventDefault(); send(); });
$("[data-skip]").addEventListener("click", () => { while (step()); playing = false; sendBtn.disabled = false; });
$("[data-share]").addEventListener("click", async () => {
  const b = $("[data-share]");
  try { await navigator.clipboard.writeText(location.href); b.textContent = "Link copied"; } catch { b.textContent = "Link in address bar"; }
  setTimeout(() => { b.textContent = "Share"; }, 2000);
});

const h = new URLSearchParams(location.hash.slice(1));
msgIn.value = h.get("m") ?? "hello, signals";
ackIn.checked = h.get("ack") !== "0";
paintClient(); paintServer();
requestAnimationFrame(frame);
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) send();

/** For tests: run the whole protocol instantly. */
function transmit(message: string, ack = true, lossRate = 0.35, seed = 1) {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const srv = new Server();
  const q = deliver(encode(message), ack, lossRate, rnd);
  for (const p of q) if (!p.lost) srv.handle(p.sig);
  return { printed: srv.printed, signals: q.length, lost: q.filter((p) => p.lost).length };
}
(globalThis as { signalBits?: unknown }).signalBits = { encode, transmit, skip: () => $("[data-skip]").click() };
document.body.dataset.ready = "true";

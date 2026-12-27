const $ = id => document.getElementById(id);
const BRL = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// [nome, título, preço, parcelas, valor da parcela, categoria, foto, busca]
let PRODUTOS = [];
const CATS = {all:"Todos",computadores:"Computadores",celulares:"Celulares",audio:"Áudio",games:"Games","tv-video":"TV & Vídeo",acessorios:"Acessórios"};
let cart = [], cat = "all", pedido = null, timer;

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function toast(m) { const t = $("toast"); t.textContent = m; t.classList.remove("hidden"); clearTimeout(timer); timer = setTimeout(() => t.classList.add("hidden"), 3000); }
function fechar() { $("sidebar").classList.add("-translate-x-full"); $("cart").classList.add("translate-x-full"); $("overlay").classList.add("hidden"); }
function abrirMenu() { fechar(); $("sidebar").classList.remove("-translate-x-full"); $("overlay").classList.remove("hidden"); }
function abrirCarrinho() { fechar(); $("cart").classList.remove("translate-x-full"); $("overlay").classList.remove("hidden"); }
function showView(v) { document.querySelectorAll(".view").forEach(s => s.classList.toggle("active", s.id === "view-" + v)); fechar(); scrollTo(0, 0); }

function filtrar() {
  const q = $("busca").value.trim().toLowerCase();
  const itens = PRODUTOS.map((p, i) => [p, i]).filter(([p]) => (cat === "all" || p[5] === cat) && `${p[0]} ${p[1]} ${p[7]} ${p[5]}`.toLowerCase().includes(q));
  $("grid").innerHTML = itens.map(([p, i]) => `<div class="bg-zinc-900 border border-zinc-700 rounded-lg p-3 flex flex-col items-center text-center">
    ${p[6] ? `<img src="https://images.unsplash.com/photo-${esc(p[6])}?auto=format&fit=crop&q=80&w=300&h=300" alt="" loading="lazy" class="w-full h-36 object-cover rounded-md mb-3">` : `<div class="w-full h-36 flex items-center justify-center bg-zinc-800 rounded-md mb-3 text-4xl text-zinc-600"><i class="fa-solid fa-box"></i></div>`}
    <h3 class="text-sm font-bold">${esc(p[1])}</h3><p class="text-xs text-zinc-400">${BRL(p[2])} à vista</p><p class="text-[10px] mb-3">${p[3] > 1 ? `em até ${p[3]}x de ${BRL(p[2] / p[3])} sem juros` : "&nbsp;"}</p>
    <button onclick="adicionar(${i})" aria-label="Adicionar" class="mt-auto w-10 h-10 bg-white text-black rounded-full"><i class="fa-solid fa-plus"></i></button></div>`).join("");
  $("vazio").classList.toggle("hidden", itens.length > 0);
  $("cats").innerHTML = Object.entries(CATS).map(([k, n]) => `<button class="cat ${k === cat ? "active" : ""}" onclick="cat='${k}';filtrar()">${n}</button>`).join("");
}
function adicionar(i) { const it = cart.find(x => x.i === i); it ? it.qtd = Math.min(99, it.qtd + 1) : cart.push({ i, qtd: 1 }); render(); abrirCarrinho(); toast(PRODUTOS[i][0] + " adicionado!"); }
function mudar(i, d) { const it = cart.find(x => x.i === i); it.qtd = Math.min(99, it.qtd + d); cart = cart.filter(x => x.qtd > 0); render(); }
const soma = () => cart.reduce((s, x) => s + PRODUTOS[x.i][2] * x.qtd, 0);
function render() {
  $("badge").textContent = cart.reduce((s, x) => s + x.qtd, 0);
  $("total").textContent = BRL(soma());
  $("finalizar").disabled = !cart.length;
  $("lista").innerHTML = cart.map(x => `<div class="flex items-center gap-3 bg-zinc-900 rounded-lg p-3 text-sm"><span class="flex-1">${esc(PRODUTOS[x.i][0])}<br><small>${BRL(PRODUTOS[x.i][2])}</small></span>
    <button onclick="mudar(${x.i},-1)" class="px-2">−</button><b>${x.qtd}</b><button onclick="mudar(${x.i},1)" class="px-2">+</button></div>`).join("") || "<p class='text-zinc-500 text-center py-10'>Seu carrinho está vazio</p>";
}

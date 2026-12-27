let semServidor = false;
function mostrarCodigo(codigo, imagem) {
  $("codigo").value = codigo;
  $("qr").innerHTML = "";
  if (imagem) $("qr").innerHTML = `<img alt="QR Code Pix" class="w-52 h-52" src="data:image/png;base64,${imagem}">`;
  else if (window.QRCode) new QRCode($("qr"), { text: codigo, width: 210, height: 210, correctLevel: QRCode.CorrectLevel.M });
  else $("qr").innerHTML = "<p class='text-black text-xs w-52'>Use o Copia e Cola abaixo.</p>";
}
const linkZap = texto => `https://wa.me/${PIX.whatsapp}?text=${encodeURIComponent(texto)}`;
const linhas = itens => itens.map(i => `• ${i.qtd}x ${i.nome} - ${BRL(i.preco * i.qtd)}`).join("\n");
async function finalizar() {
  if (!cart.length) return;
  $("finalizar").disabled = true;
  const resumo = cart.map(x => ({ nome: PRODUTOS[x.i][0], qtd: x.qtd, preco: PRODUTOS[x.i][2] }));
  const direto = () => { location.href = linkZap(`Olá! Quero fazer este pedido:\n${linhas(resumo)}\nTotal: ${BRL(soma())}`); };
  if (semServidor) { $("finalizar").disabled = false; return direto(); }
  try {
    const r = await api("/api/pedidos", { itens: cart.map(x => ({ id: PRODUTOS[x.i][8], qtd: x.qtd })) });
    pedido = { orderId: r.id, total: r.total, pixPayload: r.pix, itens: resumo };
  } catch (e) { if (e.semServidor) direto(); else toast(e.message); return; }
  finally { $("finalizar").disabled = !cart.length; }
  fechar();
  $("sucesso").classList.add("hidden"); $("pagando").classList.remove("hidden"); $("modal").classList.remove("hidden");
  $("aviso").textContent = "Confira o nome do recebedor no app do banco. A confirmação não é automática: envie o comprovante por WhatsApp.";
  $("valor").textContent = BRL(pedido.total);
  mostrarCodigo(pedido.pixPayload);
  
  $("zap").href = linkZap(`Olá! Quero fazer este pedido (${pedido.orderId}):\n${linhas(pedido.itens)}\nTotal: ${BRL(pedido.total)}\n\nPix copia e cola:\n${pedido.pixPayload}`);
  $("verificar").classList.remove("hidden");
  location.href = $("zap").href;
  cart = []; render();
  clearInterval(escuta);
  escuta = setInterval(verificarStatus, 5000);
}
function pago(id, valor) {
  if (pedido?.orderId !== id || pedido.pago) return;
  pedido.pago = true; clearInterval(escuta); cart = []; render();
  $("pagando").classList.add("hidden"); $("sucesso").classList.remove("hidden");
  $("recibo").textContent = `Pedido ${id} - ${BRL(valor || pedido.total)}`;
  window.confetti?.({ particleCount: 140, spread: 80 });
}
function fecharPix() { $("modal").classList.add("hidden"); pedido = null; clearInterval(escuta); }
async function copiar() {
  try { await navigator.clipboard.writeText($("codigo").value); }
  catch { $("codigo").select(); document.execCommand("copy"); }
  toast("Código Pix copiado!");
}
async function api(url, corpo) {
  const r = await fetch(url, corpo && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!d) throw Object.assign(new Error("Servidor indisponível"), { semServidor: true });
  if (!r.ok) throw new Error(d.erro || "Erro no servidor");
  return d;
}
let escuta;
async function verificarStatus() {
  if (!pedido) return false;
  try {
    const d = await api("/api/pedidos/" + pedido.orderId);
    if (d.status === "pago") pago(d.id, d.total);
    return d.status === "pago";
  } catch { return false; }
}
async function verificar() { if (!(await verificarStatus())) toast("Pagamento ainda não identificado."); }

$("busca").oninput = filtrar;
$("busca-home").onkeydown = e => { if (e.key === "Enter") { $("busca").value = e.target.value; cat = "all"; filtrar(); showView("products"); } };
$("contato").onsubmit = async e => {
  e.preventDefault();
  const f = e.target, dados = Object.fromEntries(new FormData(f));
  try { await api("/api/mensagens", dados); f.reset(); toast("Mensagem enviada!"); }
  catch (e) {
    if (e.semServidor) location.href = linkZap(`Olá! Sou ${dados.nome} (${dados.email} ${dados.telefone}).\n${dados.mensagem}`);
    else toast(e.message);
  }
};
async function carregar() {
  let lista = [];
  try { lista = await api("/api/produtos"); }
  catch (e) {
    if (e.semServidor) { semServidor = true; lista = RESERVA; }
    else toast(e.message);
  }
  PRODUTOS = lista.map(p => [p.nome, p.titulo, p.preco, Math.max(1, parseInt(p.parcelas) || 1), "", p.categoria, p.foto, p.busca, p.id]);
  filtrar(); render();
}
carregar();

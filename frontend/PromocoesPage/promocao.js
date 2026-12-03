const url = "http://localhost:8080/oficina/promocao";

const headers = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
};

/* ---------- Utilitários ---------- */

function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
}

async function lerErro(res, padrao) {
    try {
        const erro = await res.json();
        return erro.erro || padrao;
    } catch (e) {
        return padrao; // corpo não era JSON
    }
}

// Aceita "2026-11-10" ou [2026, 11, 10] e devolve "2026-11-10"
function dataIso(d) {
    if (Array.isArray(d) && d.length >= 3) {
        return d[0] + "-" + String(d[1]).padStart(2, "0") + "-" + String(d[2]).padStart(2, "0");
    }
    if (typeof d === "string") return d.slice(0, 10);
    return "";
}

// 2026-11-10 -> 10/11/2026
function formatarData(d) {
    const iso = dataIso(d);
    if (!iso) return d;
    const p = iso.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
}

/* ---------- Formulário de nova promoção ---------- */

function abrirFormulario() {
    document.getElementById("mensagem").value = "";
    document.getElementById("dataExpiracao").value = "";

    const painel = document.getElementById("painelForm");
    painel.classList.remove("oculto");
    painel.scrollIntoView({ behavior: "smooth", block: "center" });
    document.getElementById("mensagem").focus({ preventScroll: true });
}

function fecharFormulario() {
    document.getElementById("painelForm").classList.add("oculto");
}

/* ---------- Cadastrar ---------- */

function cadastrarPromocao() {
    const inst = {
        mensagem: document.getElementById("mensagem").value.trim(),
        dataExpiracao: document.getElementById("dataExpiracao").value
    };

    if (inst.mensagem === "" || inst.dataExpiracao === "") {
        alert("Preencha todos os campos.");
        return;
    }

    fetch(url, {
        headers: headers,
        method: "POST",
        body: JSON.stringify(inst)
    })
        .then(async res => {
            if (!res.ok) throw new Error(await lerErro(res, "Erro ao cadastrar promoção!"));
            alert("Promoção cadastrada com sucesso!");
            fecharFormulario();
            buscarPromocoes();
        })
        .catch(err => alert("Erro: " + err.message));
}

/* ---------- Listar ---------- */

function buscarPromocoes() {
    fetch(url, {
        method: "GET",
        headers: { "Accept": "application/json" }
    })
        .then(res => {
            if (!res.ok) throw new Error("Servidor respondeu " + res.status);
            return res.json();
        })
        .then(lista => exibirPromocoes(lista))
        .catch(err => {
            document.getElementById("divPrincipal").textContent = "Não foi possível carregar as promoções.";
            alert("Erro: " + err.message);
        });
}

// Selo "Ativa" ou "Expirada", conforme a data de expiração
function seloPromocao(p) {
    const iso = dataIso(p.dataExpiracao);
    if (!iso) return "";

    const hoje = new Date().toLocaleDateString("sv-SE"); // aaaa-mm-dd no fuso local
    return '<span class="selo">' + (iso >= hoje ? "Ativa" : "Expirada") + '</span>';
}

function blocoPromocao(p) {
    return '<div class="bloco">' +
               '<div class="bloco-topo">' +
                   '<div class="avatar">🏷️</div>' +
                   '<div class="bloco-titulo">' + escapar(p.mensagem) + '</div>' +
               '</div>' +
               seloPromocao(p) +
               '<div class="campos">' +
                   '<div class="campo">' +
                       '<span class="campo-rotulo">Expira em</span>' +
                       '<span class="campo-valor">' + escapar(formatarData(p.dataExpiracao) || "-") + '</span>' +
                   '</div>' +
               '</div>' +
               '<div class="acoes">' +
                   '<button data-id="' + escapar(p.id) + '" onclick="deletarPromocao(this.dataset.id)">Excluir</button>' +
               '</div>' +
           '</div>';
}

function exibirPromocoes(lista) {
    const div = document.getElementById("divPrincipal");

    if (!lista || lista.length === 0) {
        div.textContent = "Nenhuma promoção cadastrada.";
        return;
    }

    let html = '<div class="grade">';
    for (let i = 0; i < lista.length; i++) {
        html += blocoPromocao(lista[i]);
    }
    html += '</div>';
    div.innerHTML = html;
}

/* ---------- Excluir ---------- */

function deletarPromocao(id) {
    if (id === undefined || id === null || id === "") {
        alert("ID não encontrado.");
        return;
    }

    if (!confirm("Deseja realmente excluir esta promoção?")) {
        return;
    }

    fetch(url + "/" + id, {
        headers: headers,
        method: "DELETE"
    })
        .then(async res => {
            if (!res.ok) throw new Error(await lerErro(res, "Erro ao excluir promoção!"));
            alert("Excluído com sucesso");
            buscarPromocoes();
        })
        .catch(err => alert("Erro: " + err.message));
}

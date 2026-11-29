'use strict';

const porPagina = 30;
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const camposBusca = ['titulo', 'autores', 'editora'];
const obter = id => document.getElementById(id);
const normalizar = valor => (valor ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const listarGeneros = valores => valores.some(valor => valor?.trim())
  ? valores.map(valor => valor?.trim() || 'Não informado').join(' / ')
  : '';
let catalogo = [];
let resultados = [];
let pagina = 1;
let termo = '';
const numeros = new Intl.NumberFormat('pt-BR');

function elemento(tag, classe, texto) {
  const no = document.createElement(tag);
  no.className = classe;
  no.textContent = texto;
  return no;
}

function cartao(item) {
  const livro = elemento('article', 'book', '');
  livro.append(elemento('h2', 'title', item.titulo?.trim() ? item.titulo : '—'));
  if (item.autores?.trim()) livro.append(elemento('p', 'authors', item.autores));

  for (const [rotulo, valor] of [
    ['Editora', item.editora],
    ['Gênero', listarGeneros(item.generos)],
    ['Gênero Feira Clarim', listarGeneros(item.generos_feira_clarim)],
  ]) {
    if (!valor?.trim()) continue;
    const campo = elemento('div', 'meta', '');
    campo.append(elemento('b', '', rotulo + ': '), valor);
    livro.append(campo);
  }
  livro.append(elemento('p', 'code', 'Códigos: ' + item.codigos.join(', ')));

  const rodape = elemento('div', 'bottom', '');
  const preco = elemento('div', 'price-block', '');
  preco.append(
    elemento('div', 'price-label', 'Preço por exemplar'),
    elemento('div', 'price', item.preco_por?.trim() ? moeda.format(Number(item.preco_por)) : '—'),
  );
  const quantidade = elemento('div', 'quantity', '');
  quantidade.append(
    elemento('span', '', 'Disponíveis na última atualização'),
    elemento('strong', '', item.quantidade_disponivel),
  );
  rodape.append(preco, quantidade);
  livro.append(rodape);
  return livro;
}

function renderizar() {
  const total = resultados.length;
  const inicio = (pagina - 1) * porPagina;
  const cards = resultados.slice(inicio, inicio + porPagina).map(({ item }) => cartao(item));
  if (!total) cards.push(elemento('div', 'empty', termo
    ? 'Nenhum livro encontrado para esta pesquisa.'
    : 'Nenhum livro disponível na última atualização.'));
  obter('lista').replaceChildren(...cards);
  const exemplares = resultados.reduce((soma, { item }) => soma + item.quantidade_disponivel, 0);
  const quantidade = numeros.format(exemplares) + (exemplares === 1 ? ' exemplar' : ' exemplares');
  obter('status').textContent = termo
    ? numeros.format(total) + (total === 1 ? ' título encontrado' : ' títulos encontrados') + ' · ' + quantidade
    : quantidade + ' na última atualização';
  obter('pagina').textContent = 'Página ' + pagina + ' de ' + Math.max(1, Math.ceil(total / porPagina));
  obter('anterior').disabled = pagina === 1;
  obter('proximo').disabled = inicio + porPagina >= total;
}

function mudarPagina(delta) {
  pagina += delta;
  renderizar();
  window.scrollTo({ top: 0 });
}

function pesquisar() {
  if (obter('busca').disabled) return;
  termo = normalizar(obter('busca').value.trim());
  resultados = catalogo.filter(({ campos }) => campos.some(campo => campo.includes(termo)));
  pagina = 1;
  renderizar();
}

obter('pesquisa').addEventListener('submit', evento => {
  evento.preventDefault();
  pesquisar();
});

obter('busca').addEventListener('input', evento => {
  if (termo && !evento.target.value.trim()) pesquisar();
});

obter('anterior').addEventListener('click', () => mudarPagina(-1));
obter('proximo').addEventListener('click', () => mudarPagina(1));

async function carregar() {
  let dados;
  try {
    const resposta = await fetch('./catalogo.json', { cache: 'no-store' });
    if (!resposta.ok) throw new Error('Catálogo indisponível');
    dados = await resposta.json();
    catalogo = dados.itens.filter(item => item.quantidade_disponivel > 0).map(item => ({
      item,
      campos: [
        ...camposBusca.map(campo => normalizar(item[campo])),
        ...item.codigos.map(normalizar),
        ...item.generos.map(normalizar),
        ...item.generos_feira_clarim.map(normalizar),
      ],
    }));
  } catch {
    obter('status').textContent = 'Não foi possível carregar o catálogo. Recarregue a página ou verifique se catalogo.json está disponível no servidor.';
    return;
  }

  resultados = catalogo;
  renderizar();
  obter('atualizacao').textContent = 'Catálogo atualizado em ' + dados.atualizado_em;
  obter('atualizacao').hidden = false;
  const totalTitulos = obter('total-titulos');
  if (totalTitulos) {
    totalTitulos.textContent = numeros.format(catalogo.length) +
      (catalogo.length === 1 ? ' título disponível' : ' títulos disponíveis');
    totalTitulos.hidden = false;
  }
  obter('busca').disabled = false;
  obter('pesquisar').disabled = false;
  document.querySelector('.pagination').hidden = false;
}

carregar();

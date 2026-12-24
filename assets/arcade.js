'use strict';

const games = JSON.parse(document.querySelector('#catalog').textContent);
const grid = document.querySelector('.games');
const filters = document.querySelector('.filters');
const search = document.querySelector('input[type=search]');
const themeButton = document.querySelector('.theme');
const template = document.querySelector('#game-card');
const dialog = document.querySelector('#instructions');
const play = dialog.querySelector('.play');
let category = '';

function syncTheme() {
  const light = document.documentElement.dataset.theme === 'light';
  const label = light ? 'Use dark theme' : 'Use light theme';
  themeButton.setAttribute('aria-label', label);
  themeButton.title = label;
  document.querySelector('meta[name=theme-color]').content = light ? '#f7f7fb' : '#10131d';
}

themeButton.addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  syncTheme();
  try {
    localStorage.setItem('arcade.theme', root.dataset.theme);
  } catch { /* Theme switching still works with storage disabled. */ }
});

function makeIcon(game) {
  if (game.image) {
    const image = new Image();
    image.alt = '';
    image.src = game.image;
    return image;
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#icon-' + game.icon);
  svg.append(use);
  return svg;
}

function showInstructions(game) {
  dialog.dataset.color = game.color;
  dialog.querySelector('.art').replaceChildren(makeIcon(game));
  dialog.querySelector('h2').textContent = 'How to play ' + game.name;
  dialog.querySelector('p').textContent = game.instructions;
  play.href = game.url;
  dialog.showModal();
  dialog.scrollTop = 0;
}

dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
play.addEventListener('click', () => dialog.close());

function makeCard(game) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.dataset.color = game.color;
  card.querySelector('.launch').href = game.url;
  card.querySelector('.art').append(makeIcon(game));
  card.querySelector('.title').textContent = game.name;
  card.querySelector('.desc').textContent = game.description;

  const help = card.querySelector('.help');
  if (game.instructions) {
    help.setAttribute('aria-label', 'How to play ' + game.name);
    help.addEventListener('click', () => showInstructions(game));
  } else {
    help.remove();
  }
  return card;
}

const cards = games.map(game => ({
  element: makeCard(game),
  categories: game.categories,
  keywords: [game.name, game.description, ...game.categories].join(' ').toLowerCase()
}));
grid.append(...cards.map(card => card.element));

function updateResults() {
  const query = search.value.trim().toLowerCase();
  let total = 0;
  for (const card of cards) {
    const match = (!category || card.categories.includes(category)) && card.keywords.includes(query);
    card.element.hidden = !match;
    if (match) total++;
  }

  for (const button of filters.children) {
    button.setAttribute('aria-pressed', button.value === category);
  }
  const empty = !games.length && !query;
  document.querySelector('.empty').hidden = !empty;
  document.querySelector('.no-results').hidden = empty || total > 0;
  document.querySelector('#count').textContent = total + (total === 1 ? ' game' : ' games');
}

const categories = new Set(games.flatMap(game => game.categories));
filters.hidden = categories.size === 0;
for (const value of ['', ...categories]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.value = value;
  button.textContent = value || 'All games';
  button.addEventListener('click', () => {
    category = value;
    updateResults();
  });
  filters.append(button);
}

search.addEventListener('input', updateResults);
document.querySelector('#reset').addEventListener('click', () => {
  search.value = '';
  category = '';
  updateResults();
  search.focus();
});

syncTheme();
updateResults();

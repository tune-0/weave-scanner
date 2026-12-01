import { GROUPS, WEAVES } from './catalog.js';
import { weaveDiagram, weaveVariants } from './diagrams.js';

/** Create an element with an optional class and text. */
export function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** The diagram we draw ourselves, so innerHTML is safe here. */
function diagramBox(className, svgText) {
  const box = el('div', className);
  box.innerHTML = svgText;
  return box;
}

/** One weave as a card: diagram, name, how to recognise it, examples, variants and a Care note. Shared by Guide and Identify. */
export function createWeaveCard(weave) {
  const card = el('article', 'weave-card');
  card.dataset.weave = weave.id;

  const head = el('header', 'weave-card__head');
  const titles = el('div', 'weave-card__titles');
  const title = el('h4', 'weave-card__title', weave.title);
  titles.append(title, el('p', 'weave-card__aka', weave.aka));
  if (weave.scannable) title.append(el('span', 'badge badge--small', 'Scanner'));
  head.append(diagramBox('weave-card__diagram', weaveDiagram(weave.id, `${weave.title} diagram`)), titles);

  const how = weave.scannable
    ? 'The scanner can read this from a photo.'
    : 'A photo alone cannot confirm this. Use the questions in Identify, and check the label or the maker.';
  card.append(head, el('p', 'weave-card__tell', weave.tell));

  const variants = weaveVariants(weave.id);
  if (variants.length) {
    const strip = el('div', 'weave-card__variants');
    for (const variant of variants) {
      const item = el('figure', 'weave-card__variant');
      item.append(diagramBox('weave-card__thumb', variant.svg), el('figcaption', '', variant.label));
      strip.append(item);
    }
    card.append(strip);
  }

  const examples = el('p', 'weave-card__examples');
  examples.append(el('strong', '', 'Examples: '), weave.examples);

  const careId = `care-${weave.id}`;
  const careButton = el('button', 'weave-card__care', 'Care');
  careButton.type = 'button';
  careButton.setAttribute('aria-expanded', 'false');
  careButton.setAttribute('aria-controls', careId);
  const careText = el('p', 'weave-card__care-text', weave.care);
  careText.id = careId;
  careText.hidden = true;
  careButton.addEventListener('click', () => {
    careText.hidden = !careText.hidden;
    careButton.setAttribute('aria-expanded', String(!careText.hidden));
  });

  card.append(examples, el('p', 'weave-card__how muted', how), careButton, careText);
  return card;
}

/** The searchable grid of every weave, grouped. Returns `focus(id)`, which scrolls to a card and highlights it. */
export function mountGuide(listRoot, searchInput) {
  const render = () => {
    const query = searchInput.value.trim().toLowerCase();
    const matches = WEAVES.filter((weave) => `${weave.name} ${weave.aka} ${weave.tell} ${weave.examples}`.toLowerCase().includes(query));
    const sections = GROUPS.map((group) => {
      const inGroup = matches.filter((weave) => weave.group === group);
      if (!inGroup.length) return null;
      const section = el('section', 'group');
      const grid = el('div', 'weave-grid');
      grid.append(...inGroup.map(createWeaveCard));
      section.append(el('h3', 'label', group), grid);
      return section;
    }).filter(Boolean);
    listRoot.replaceChildren(...(sections.length ? sections : [el('p', 'muted', 'No weave matches that search.')]));
  };
  searchInput.addEventListener('input', render);
  render();

  return {
    focus(id) {
      if (searchInput.value) {
        searchInput.value = '';
        render(); // a search could be hiding the card
      }
      const card = listRoot.querySelector(`[data-weave="${CSS.escape(id)}"]`);
      if (!card) return;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      card.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      card.classList.add('is-focus');
      setTimeout(() => card.classList.remove('is-focus'), 2400);
    },
  };
}

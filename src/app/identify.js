import { TREE, WEAVES } from './catalog.js';
import { createWeaveCard, el } from './guide.js';

const weaveById = new Map(WEAVES.map((weave) => [weave.id, weave]));

function gridOf(ids) {
  const grid = el('div', 'weave-grid');
  grid.append(...ids.map((id) => createWeaveCard(weaveById.get(id))));
  return grid;
}

/** A short question flow that narrows a fabric to candidate weaves. Works offline. */
export function mountIdentify(root) {
  const trail = ['start'];

  const goTo = (key) => {
    trail.push(key);
    render();
  };

  const back = () => {
    trail.pop();
    render();
  };

  const restart = () => {
    trail.splice(1);
    render();
  };

  const backButton = () => {
    const button = el('button', 'text-button', trail.length > 1 ? 'Back' : '');
    button.type = 'button';
    button.addEventListener('click', back);
    button.hidden = trail.length < 2;
    return button;
  };

  const showQuestion = (node) => {
    const options = node.options.map((option) => {
      const button = el('button', 'choice', option.label);
      button.type = 'button';
      button.addEventListener('click', () => goTo(option.next ?? option.ids));
      return button;
    });
    root.replaceChildren(el('h3', 'question', node.question), el('div', 'choices'), backButton());
    root.querySelector('.choices').append(...options);
  };

  const showCandidates = (ids) => {
    const again = el('button', 'text-button', 'Start over');
    again.type = 'button';
    again.addEventListener('click', restart);
    root.replaceChildren(
      el('h3', 'question', 'It could be'),
      gridOf(ids),
      el('p', 'muted', 'Check the label, and compare with the Guide.'),
      backButton(),
      again,
    );
  };

  function render() {
    const current = trail.at(-1);
    if (Array.isArray(current)) showCandidates(current);
    else showQuestion(TREE[current]);
  }

  render();
}

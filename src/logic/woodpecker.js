import { FOODS } from './foodMatch.js';

export const trees = [
  ['Fallen trunk', 'This trunk lies on the forest floor. It can shelter insects, but it has no standing cavity for this nest.'],
  ['Mature tree', 'A high cavity in this standing trunk offers shelter. Nearby trees provide insects and nuts.'],
  ['Young tree', 'This sapling may provide habitat in the future. Its thin trunk has no nesting cavity yet.']
];

export const responses = [
  ['Ask the municipality to protect the tree', 'Ask the owner or municipality to work with wildlife professionals to assess safe ways to keep this habitat. The outcome depends on that assessment.'],
  ['Support removing the tree', 'Removal would take away the cavity. Ask for a habitat assessment before a decision is made.'],
  ['Support removal and plant a sapling', 'Planting helps future habitat, but a sapling cannot replace this cavity today. Consider preserving the existing tree.']
];

export function initial() {
  return { stage:0, foods:[], tree:0, inspected:false, chosen:false, protected:false, feedback:'' };
}

export function ready(s) {
  return [true, s.foods.length === FOODS.length, s.chosen, s.protected, false][s.stage];
}

export function update(s, action, value) {
  if (action === 'restart') return initial();
  if (action === 'next' && ready(s)) return {...s, stage:s.stage+1, feedback:''};
  if (action === 'back' && s.stage > 0) return {...s, stage:s.stage-1, feedback:''};
  if (s.stage === 1 && action === 'collect') {
    const food = FOODS.find(f => f.id === value);
    if (!food) return {...s, feedback:'A stone offers no food. Look for an insect, a nut or fruit.'};
    if (!s.foods.includes(value)) return {...s, foods:[...s.foods,value], feedback:food.name+' collected. '+food.fact};
  }
  if (s.stage === 2) {
    if (action === 'look' && !s.chosen && Number.isInteger(value) && trees[value])
      return {...s, tree:value, inspected:false, feedback:''};
    if (action === 'inspect') return {...s, inspected:true};
    if (action === 'choose' && s.inspected) {
      const chosen = s.tree === 1;
      return {...s, chosen, feedback:chosen ? 'This standing tree has a sheltered nesting cavity.' :
        s.tree === 0 ? 'A fallen log is too low. Look for a cavity above the ground.' : 'This trunk is too thin. Look for a mature tree with a cavity.'};
    }
  }
  if (s.stage === 3 && action === 'respond' && responses[value] && !s.protected)
    return {...s, protected:value === 0, feedback:responses[value][1]};
  return s;
}

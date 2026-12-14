export const FOODS = [
  { id:'beetle', name:'Beetle', fact:'Insects can be part of a Red-headed Woodpecker’s diet.' },
  { id:'acorn', name:'Acorn', fact:'Red-headed Woodpeckers can eat acorns and other nuts.' },
  { id:'berries', name:'Berries', fact:'Fruits and berries are among the foods this bird eats.' }
];

export function createFoodMatchState() {
  return { matched: [], feedback: '' };
}

export function attemptMatch(state, leftId, rightId) {
  const food = FOODS.find(item => item.id === leftId);
  if (!food || leftId !== rightId) {
    return { ...state, feedback: 'Those halves don’t fit. Try another piece.' };
  }
  if (state.matched.includes(leftId)) return { ...state };
  return {
    matched: [...state.matched, leftId],
    feedback: food.name + ' joined! ' + food.fact
  };
}

export function resetFoodMatch() {
  return createFoodMatchState();
}

export function isFoodMatchComplete(state) {
  return FOODS.every(food => state.matched.includes(food.id));
}

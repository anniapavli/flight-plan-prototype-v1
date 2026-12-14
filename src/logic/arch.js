export const birds = {
  woodpecker: {
    name: 'Red-headed Woodpecker',
    activity: 'Guide the Beetle',
    habitat: 'This woodpecker digs a nesting cavity in a dead tree or a dead limb. Removing those trees can take away places to raise its young.',
    food: 'It eats insects, nuts such as acorns, and fruits such as berries.',
    action: 'Keep suitable nesting trees where safe. Plant native trees to provide food and future habitat.',
    intro: 'Follow a cavity nester that feeds on insects, nuts and fruit.'
  },
  swift: {
    name: 'Chimney Swift',
    activity: 'Pull for Insects',
    habitat: 'Swifts once nested in large hollow trees. They also use suitable open masonry chimneys and some barns. When these spaces disappear, swifts lose nesting sites.',
    food: 'Swifts catch insects in flight. Fewer flying insects mean less food.',
    action: 'Grow native plants to support insects. Ask a local conservation group how to protect nesting sites before planning chimney work.',
    intro: 'Meet a bird that catches insects in flight and nests on sheltered vertical walls.'
  }
};

export function createCollection() {
  const collected = new Set();
  return {
    earn(id) {
      if (Object.hasOwn(birds,id)) collected.add(id);
    },
    label(id) {
      return collected.has(id) ? 'Collected' : 'Preview · Complete ' + birds[id].activity + ' to collect';
    }
  };
}

export function missionFor(hash) {
  const id = hash.split('/')[1];
  return Object.hasOwn(birds,id) ? id : null;
}

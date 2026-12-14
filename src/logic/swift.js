export const sites = [
  ['Capped chimney', 'A solid cap covers the opening. A swift cannot enter.', 'The cap blocks access. Look for an entrance and rough inner walls.'],
  ['Masonry chimney', 'This example has an accessible opening and sound, rough brick walls inside.', 'Potentially suitable! Swifts can cling to rough walls. An opening alone is no guarantee. Leave real assessments to professionals.'],
  ['Metal-lined chimney', 'The opening is clear, but the inner surface is smooth metal.', 'These smooth walls offer little grip. Look for rough masonry.']
];
export const responses = [
  ['Support reducing unnecessary insecticide use', 'Bird-friendly insect management can help keep food available. The outcome depends on local conditions.'],
  ['Ignore the situation', 'Doing nothing leaves the loss of insect food unaddressed. Consider how the community can help.'],
  ['Suggest more insecticide', 'More spraying could reduce the food supply further. Leave chemical decisions to qualified professionals.']
];
export const goal = 4;
export function initial() {
  return {stage:0, site:0, inspected:false, chosen:false, caught:[], protected:false, feedback:''};
}
export function ready(s) {
  return [true,s.chosen,s.caught.length===goal,s.protected,false][s.stage];
}
export function update(s,action,value) {
  if (action==='restart') return initial();
  if (action==='next' && ready(s)) return {...s,stage:s.stage+1,feedback:''};
  if (action==='back' && s.stage>0) return {...s,stage:s.stage-1,feedback:''};
  if (s.stage===1 && !s.chosen) {
    if (action==='look' && Number.isInteger(value) && sites[value])
      return {...s,site:value,inspected:false,feedback:''};
    if (action==='inspect') return {...s,inspected:true};
    if (action==='choose' && s.inspected)
      return {...s,chosen:s.site===1,feedback:sites[s.site][2]};
  }
  if (s.stage===2 && action==='catch' && Number.isInteger(value) && value>=0 && value<goal && !s.caught.includes(value)) {
    const caught = [...s.caught,value];
    return {...s,caught,feedback:caught.length===goal
      ? 'Swifts catch insects in flight. Healthy insect populations keep food available.'
      : 'Caught in flight!'};
  }
  if (s.stage===3 && !s.protected && action==='respond' && Number.isInteger(value) && responses[value])
    return {...s,protected:value===0,feedback:responses[value][1]};
  return s;
}

export const scenes = {
  tree: ["Neelam's Christmas Tree", 'Every little light on this tree carries a Christmas wish for you.'],
  valley: ['A Winter Wonderland', 'A little snow for you, Neelam. I thought you might fancy a change from all that rain! 😂'],
  ridge: ['Above the Clouds', 'May the year ahead bring you new opportunities, beautiful views and plenty of reasons to smile.'],
  cabin: ['A Cosy Christmas Retreat', 'The fire is warm, the kettle is on, and the chocolate is waiting. Time for a little break, Neelam!'],
  summit: ['A Wish from Afar', 'Thousands of miles away, but only a little Christmas wish apart. From Ningbo to the UK, Merry Christmas, Neelam!']
};
export const periods = {
  dawn: ['Early Morning', "Good morning, early bird! Don't forget your cuppa."],
  noon: ['Midday', 'Time for a little sunshine and a well-earned break.'],
  dusk: ['Golden Evening', 'Time to put your feet up and enjoy the evening.'],
  night: ['Christmas Night', 'Let the stars shine a little brighter for you tonight.']
};
export const weather = {
  clear: ['Clear Skies'], snow: ['Gentle Snow'], heavy: ['Heavy Snow'], blizzard: ['Snowstorm'],
  rain: ['Typical British Weather', "Oh look, it's raining again! 😂", "But we both know that won't stop you!"],
  sun: ['Sunshine from Ningbo', 'A little sunshine from Ningbo, just for you!']
};
export const defaults = {
  view:'tree', period:'night', weather:'snow', mode:'TREE',
  amount:1, size:1, speed:1, wind:.32, tree:1, fairy:1, twinkle:1, dust:1,
  galaxy:1.8, aurora:1.5, fireworks:6, rotation:false, particle:false, parallax:true,
  range:1, thickness:1, tilt:.62, randomness:1, depth:1, roll:.22
};
export const world = {...defaults};

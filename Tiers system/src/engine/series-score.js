'use strict';
// Recover completed games only. Never infer a winner from a missing or tied score.
module.exports=function seriesScore(f){
 const wins=[f.homeWins||0,f.awayWins||0],games=f.games;
 if(!Array.isArray(games)||!games.length||!(f.bestOf>1))return wins;
 const actual=[f.upperAdvantage===1?1:0,0],limit=Math.ceil(f.bestOf/2);
 for(const g of games){
  if(!Number.isInteger(g?.homeGoals)||!Number.isInteger(g?.awayGoals)||g.homeGoals===g.awayGoals||g.played===false||Math.max(...actual)>=limit)return wins;
  actual[Number(g.awayGoals>g.homeGoals)]++;
 }
 return actual.every((v,i)=>v>=wins[i])?actual:wins;
};

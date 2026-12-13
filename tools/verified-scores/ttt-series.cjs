"use strict";
// Offline verifier pilot, not wired to any client, database or public API.
// trustedOpponentDraws MUST come from a server-owned, per-turn transcript;
// accepting this argument from the player would invalidate verification.
const VERSION = "ttt-series-v1";
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function winner(board) {
  for (const [a,b,c] of LINES) if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  return board.every(Boolean) ? "draw" : null;
}
const fail = reason => ({ok:false,reason});
function verifySeries(payload, trustedOpponentDraws) {
  if (!payload || payload.version !== VERSION) return fail("version");
  const moves = payload.boards;
  if (!Array.isArray(moves) || moves.length !== 5 ||
      !Array.isArray(trustedOpponentDraws) || trustedOpponentDraws.length !== 5) return fail("series_length");
  if (!Number.isSafeInteger(payload.claimedScore) || payload.claimedScore < 0 || payload.claimedScore > 5) return fail("score_range");
  let score = 0;
  const results = [];
  for (let n=0;n<5;n++) {
    const xs=moves[n], draws=trustedOpponentDraws[n];
    if (!Array.isArray(xs) || xs.length<1 || xs.length>5 || !Array.isArray(draws) || draws.length>4) return fail("board_length");
    const board=Array(9).fill("");
    let result=null, ai=0;
    for (const cell of xs) {
      if (result) return fail("trailing_move");
      if (!Number.isInteger(cell) || cell<0 || cell>8 || board[cell]) return fail("illegal_move");
      board[cell]="X";
      result=winner(board);
      if (!result) {
        const legal=board.flatMap((v,i)=>v?[]:[i]);
        const draw=draws[ai++];
        if (!Number.isInteger(draw) || draw<0 || draw>=legal.length) return fail("opponent_transcript");
        board[legal[draw]]="O";
        result=winner(board);
      }
    }
    if (!result) return fail("incomplete_board");
    if (ai!==draws.length) return fail("trailing_opponent_draw");
    results.push(result);
    if(result==="X")score++;
  }
  if(score!==payload.claimedScore)return fail("score_mismatch");
  return {ok:true,gameId:"tic-tac-toe",version:VERSION,score,results};
}
module.exports={VERSION,verifySeries};

// Lofimon against another player. Two browsers meet in a room of two (the Party object in workers/presence) and
// tell each other only their team, half a seed and what they choose; both then play the same battle from rules.js,
// which gives the same result on both sides. Nothing is at stake but snowflakes, so there is no referee: every
// choice carries the health both sides should have, and if the two ever disagree the match is called off.
//
// Messages are short lists of numbers:
//   [1, round, stage, half, n, a, b, c]            stage 0 busy, 1 free to play, 2 let's start; a b c: numbers in the Lofidex
//   [2, round, step, type, index, timing, health]  my choice for this step (type: 0 move, 1 swap, 2 send)
//   [3, round]                                     I give up       [4, round]  you took too long
import { DEX } from './dex.js';
import { SOCKET_URL } from '../rides/party.js';

export const DUEL_LV = 8, THINK = 30, PATIENCE = 70; // everyone's level in a duel; seconds to choose; seconds before a silent friend has left
const TYPES = ['move', 'swap', 'send'];

export function createDuel(fun, { team, onChange }) {
  let ws = null, room = null, mate = null, tries = 0, retry = 0, beat = 0, here = false, round = 0, half = 0, stage = 0, hello = null, playing = false, step = 0, over = null, ask = null, last = null, foe = null;
  const got = new Map(), me = () => fun.presence.me();
  const post = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); }, say = (...d) => post({ t: 's', d });
  const greet = () => { if (!mate || playing) return; const T = team(); say(1, round, stage, half, T.length, ...[0, 1, 2].map((i) => (T[i] ? DEX.findIndex((d) => d.id === T[i]) : -1))); };
  const fresh = () => { half = Math.floor(Math.random() * 4294967296); stage = 0; step = 0; over = null; last = null; got.clear(); };
  // the end of a match from outside it: 'gave' | 'left' | 'late' (theirs), 'lost' | 'slow' (mine)
  const end = (why) => { if (!playing || over) return; over = why; const a = ask; ask = null; a?.res(null); onChange('over'); };

  function connect() {
    const s = new WebSocket(`${SOCKET_URL.replace(/\/$/, '')}/?room=lofimon${room ? `&with=${room}` : ''}`); ws = s;
    s.onopen = () => { tries = 0; post({ t: 'hi', ...me() }); };
    s.onmessage = (e) => {
      if (ws !== s) return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'room') {
        here = true; const o = m.all.find((p) => p.id !== me().id) || null;
        if (o?.id !== mate?.id) { const was = mate; if (was) end('left'); mate = o; hello = null; if (!playing) { round = 0; fresh(); } onChange(o ? 'came' : was ? 'went' : 'open'); } else if (!o) onChange('open');
        greet();
      }
      if (m.t !== 's' || m.id !== mate?.id) return; const [k, r, ...d] = m.d;
      if (k === 1) { hello = { round: r, stage: d[0], half: d[1] >>> 0, team: d.slice(3, 3 + Math.max(0, Math.min(3, d[2]))).map((i) => DEX[i]?.id).filter(Boolean) }; }
      if (r !== round || !playing) return;
      if (k === 2) { const c = { type: TYPES[d[1]], i: d[2], to: d[2], timing: d[3], sum: d[4] }; if (!got.has(d[0])) got.set(d[0], c); if (ask?.step === d[0]) { const a = ask; ask = null; a.res(c); } }
      if (k === 3) end('gave'); if (k === 4) end('slow');
    };
    s.onclose = () => {
      if (ws !== s) return; ws = null; here = false; mate = null; hello = null; if (playing) end('lost');
      if (beat && tries++ < 6) { retry = setTimeout(connect, Math.min(20000, 1000 * 2 ** tries)); onChange('open'); } else api.close('lost');
    };
  }

  const api = {
    can: !!SOCKET_URL, get on() { return !!beat; }, get here() { return here; }, get mate() { return mate; }, get playing() { return playing; }, get over() { return over; }, get stage() { return stage; }, get theirStage() { return hello?.round === round ? hello.stage : 0; }, get room() { return room; },
    link: () => `${location.origin}${location.pathname}?join=${me().id}&ride=lofimon`,
    // with: the id of whoever's private room it is; without one, the first room with a place in it
    open(withId = null) { if (!SOCKET_URL) return; api.close(); room = withId; tries = 0; round = 0; fresh(); beat = setInterval(() => { greet(); if (last) say(...last); }, 1500); connect(); onChange('open'); },
    close(why = 'closed') { const was = !!beat; clearInterval(beat); clearTimeout(retry); beat = 0; const s = ws; ws = null; here = false; mate = null; hello = null; if (playing) end('lost'); playing = false; s?.close(1000); if (was) onChange(why); },
    // called every frame while there is company: free, are we able to play now? gives the match once both have said yes
    settle(free) {
      if (!mate || playing) return null; const T = hello?.round === round ? hello : null, want = !free ? 0 : T?.stage ? 2 : 1;
      if (want !== stage) { stage = want; greet(); onChange('stage'); }
      if (stage < 2 || T.stage < 2 || !T.team.length) return null;
      const mine = team(), n = Math.min(mine.length, T.team.length); playing = true; foe = mate.id; step = 0; over = null; got.clear();
      return { seed: (half ^ T.half) >>> 0, mine: mine.slice(0, n), theirs: T.team.slice(0, n), flip: me().id > mate.id, mate };
    },
    // my choice for this step, then theirs; null if the match ended while we waited
    tell(a, sum) { last = [2, round, step, TYPES.indexOf(a.type), a.type === 'move' ? a.i : a.to, a.timing || 0, sum]; say(...last); },
    their() { if (got.has(step)) return Promise.resolve(got.get(step)); if (over) return Promise.resolve(null); return new Promise((res) => { ask = { step, res, since: performance.now() }; }); },
    get has() { return got.has(step); }, next() { step++; },
    // seconds we have been waiting for them; past PATIENCE the match is ours
    get waited() { if (!ask) return 0; const s = (performance.now() - ask.since) / 1000; if (s > PATIENCE) { say(4, round); end('late'); } return s; },
    quit() { say(3, round); }, done() { playing = false; round = mate?.id === foe ? round + 1 : 0; fresh(); },
  };
  return api;
}

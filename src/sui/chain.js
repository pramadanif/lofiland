// Lofiglow on Sui: the wallet (dApp Kit: any Sui wallet in the browser, Slush
// for Google sign-in, or our own Guest Pass, src/sui/guest.js), reads over gRPC (public JSON-RPC is gone),
// gas paid by the game for its own moments (src/app/api/sponsor), and the
// four things the game writes: lighting the Well of Light, posting
// an arena score, claiming a Giant Claw plush and donating to Lofi
// Foundation. The game lives on testnet, so playing is free; gifts alone go
// on mainnet, as real SUI straight to the Foundation, and are then recorded
// (with a PatronLantern) on testnet. Scores and plushies are signed by our attestor first
// (src/app/api/attest). Holding $LOFI on mainnet is read too: holders get a
// cheaper go on the Giant Claw. So are the wallet's Mystic Yetis (owned
// outright or kept in a kiosk), which Lofi can wear (src/game/fun/look.js).
import { createDAppKit } from '@mysten/dapp-kit-core';
import '@mysten/dapp-kit-core/web';
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { Transaction } from '@mysten/sui/transactions';
import { bcs } from '@mysten/sui/bcs';
import { fromBase64, toBase64 } from '@mysten/sui/utils';
import D from './deployment.json';
import { GUEST, guestInitializer } from './guest.js';

export const LOFI_COIN = '0xf22da9a24ad027cccb5f2d496cbe91de953d363513db08a3a734d361c7c17503::LOFI::LOFI';
export const MYSTIC_YETI = '0xb07b09b016d28f989b6adda8069096da0c0a0ff6490f6e0866858c023b061bee::mystic_yeti::MysticYeti';
const KIOSK_CAP = '0x2::kiosk::KioskOwnerCap';
// most Mystic Yetis sit in personal kiosks (Tradeport's), whose cap is wrapped in this
const PERSONAL_KIOSK_CAP = '0x0cb4bcc0560340eb1a1b929cabe56b33fc6449820ec8c1980d69bb98b649b802::personal_kiosk::PersonalKioskCap';
const MAINNET_GRAPHQL = 'https://graphql.mainnet.sui.io/graphql';
const DEEPBOOK = 'https://deepbook-indexer.mainnet.mystenlabs.com/ticker'; // DeepBook v3's public indexer (mainnet)
const priceCache = { at: 0, sui: 0 }, nameCache = new Map();
const LOFI_POOL = '0xd6918afa64d432b84b48088d165b0dda0b7459463a7d66365f7ff890cae22d2d'; // the LOFI/SUI pool on Cetus
const URLS = { testnet: 'https://fullnode.testnet.sui.io:443', mainnet: 'https://fullnode.mainnet.sui.io:443' };
const MIST = 1_000_000_000n;

// a Cave Tycoon mine, as stored on chain (move/lofiglow/sources/tycoon.move)
const MineBcs = bcs.struct('Mine', { id: bcs.Address, owner: bcs.Address, crystals: bcs.u64(), mined: bcs.u64(), levels: bcs.vector(bcs.u8()), last_ms: bcs.u64() });

// a player's Lofimon (move/lofiglow/sources/lofimon.move)
const LofidexBcs = bcs.struct('Lofidex', {
  id: bcs.Address, mons: bcs.vector(bcs.struct('Mon', { kind: bcs.u8(), level: bcs.u8(), xp: bcs.u16(), caught: bcs.u32() })), found: bcs.u64(), seen: bcs.u32(),
  team: bcs.vector(bcs.u8()), globes: bcs.vector(bcs.u32()), cup_best: bcs.u32(), cup_wins: bcs.u32(), duels: bcs.u32(), duels_won: bcs.u32(), saves: bcs.u64(), saved_ms: bcs.u64(),
});

const Entry = bcs.struct('Entry', { player: bcs.Address, score: bcs.u64() });
const Arena = bcs.struct('Arena', {
  slug: bcs.string(), name: bcs.string(), author: bcs.Address, source_url: bcs.string(),
  approved: bcs.bool(), plays: bcs.u64(), top: bcs.vector(Entry),
  players: bcs.struct('Table', { id: bcs.Address, size: bcs.u64() }),
});

export const explorer = (digest, network = D.network) => `https://suiscan.xyz/${network}/tx/${digest}`;
export const objectUrl = (id, network = D.network) => `https://suiscan.xyz/${network}/object/${id}`;
export const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function createChain() {
  const client = new SuiGrpcClient({ network: D.network, baseUrl: URLS[D.network] });
  const mainnet = new SuiGrpcClient({ network: 'mainnet', baseUrl: URLS.mainnet });
  const kit = createDAppKit({
    networks: [D.network, 'mainnet'], // the game on testnet; gifts to Lofi Foundation on mainnet
    defaultNetwork: D.network,
    enableBurnerWallet: typeof location !== 'undefined' && new URLSearchParams(location.search).has('burner'), // ?burner: a throwaway wallet for testing
    walletInitializers: [guestInitializer],
    createClient: (network) => (network === D.network ? client : new SuiGrpcClient({ network, baseUrl: URLS[network] })),
  });
  const conn = () => kit.stores.$connection.get();
  const address = () => (conn().isConnected ? conn().account?.address : null);
  const isGuest = () => conn().isConnected && conn().wallet?.name === GUEST;
  // connect the Guest Pass, unless a wallet is connected already
  const guest = async () => {
    if (address()) return;
    if (conn().status !== 'disconnected') throw new Error('your wallet is still connecting, try again in a moment');
    const wallet = kit.stores.$wallets.get().find((w) => w.name === GUEST);
    if (!wallet) throw new Error('the Guest Pass is not ready yet, try again in a moment');
    await kit.connectWallet({ wallet });
  };

  // the game pays the gas when its sponsor will (null when it won't: then the wallet pays; a guest
  // has no SUI to pay with, so it hears why instead)
  const sponsored = async (tx) => {
    let r;
    try {
      const kind = await tx.build({ client, onlyTransactionKind: true });
      r = await fetch('/api/sponsor', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: toBase64(kind), sender: address() }) });
    } catch (e) { if (isGuest()) throw e; return null; }
    if (!r.ok) {
      if (isGuest()) throw new Error((await r.json().catch(() => ({}))).error || 'the gas station is closed right now');
      return null;
    }
    const { bytes, sponsorSignature } = await r.json();
    const { signature } = await kit.signTransaction({ transaction: bytes }); // a refusal here stops everything
    const res = await client.executeTransaction({ transaction: fromBase64(bytes), signatures: [signature, sponsorSignature] });
    if (res.FailedTransaction) throw new Error(res.FailedTransaction.status.error?.message || 'the transaction failed');
    return res.Transaction.digest;
  };
  const run = async (build, { sponsor = true } = {}) => {
    const tx = new Transaction();
    build(tx);
    let digest = sponsor ? await sponsored(tx) : null;
    if (!digest) {
      const res = await kit.signAndExecuteTransaction({ transaction: tx });
      if (res.FailedTransaction) throw new Error(res.FailedTransaction.status.error?.message || 'the transaction failed');
      digest = res.Transaction.digest;
    }
    await client.waitForTransaction({ digest }).catch(() => {});
    return digest;
  };
  const attest = async (body) => {
    const r = await fetch('/api/attest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, player: address() }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `the score server said ${r.status}`);
    return j;
  };
  const sigBytes = (b64) => Array.from(atob(b64), (c) => c.charCodeAt(0));

  return {
    kit,
    address,
    isGuest,
    guest,
    network: D.network,
    onChange: (fn) => kit.stores.$connection.subscribe(fn),

    // ------------------------------------------------ reads
    async lights() {
      const { object } = await client.getObject({ objectId: D.den, include: { json: true } });
      return Number(object.json.lights);
    },
    async hasLit(who = address()) {
      if (!who) return false;
      const { object } = await client.getObject({ objectId: D.den, include: { json: true } });
      try {
        await client.getDynamicField({ parentId: object.json.lit.id, name: { type: 'address', bcs: bcs.Address.serialize(who).toBytes() } });
        return true;
      } catch { return false; }
    },
    async donations() {
      const { object } = await client.getObject({ objectId: D.stats, include: { json: true } });
      return Number(object.json.donations);
    },
    // real gifts made through the game on mainnet, as recorded on testnet: { gifts, sui }
    async mainnetGifts() {
      if (!D.mainnetGifts) return { gifts: 0, sui: 0 };
      const { object } = await client.getObject({ objectId: D.mainnetGifts, include: { json: true } });
      return { gifts: Number(object.json.gifts), sui: Number(object.json.total_mist) / 1e9 };
    },
    // the player's real SUI on mainnet (what a gift can come from)
    async mainnetSui(who = address()) {
      if (!who) return 0;
      try { return Number((await mainnet.getBalance({ owner: who, coinType: '0x2::sui::SUI' })).balance.balance) / 1e9; } catch { return 0; }
    },
    // SUI in US dollars: the last trade on DeepBook's SUI/USDC pool (cached a minute)
    async suiPrice() {
      if (Date.now() - priceCache.at < 60_000) return priceCache.sui;
      try {
        const j = await (await fetch(DEEPBOOK)).json();
        const p = Number(j?.SUI_USDC?.last_price);
        if (p > 0) Object.assign(priceCache, { at: Date.now(), sui: p });
      } catch {}
      return priceCache.sui;
    },
    // $LOFI's price, read on chain: LOFI/SUI from the Cetus pool's own state (its sqrt price; both coins have 9
    // decimals), times SUI/USDC from DeepBook. DeepBook has no LOFI pool, so this is the honest way to price it there.
    async lofiPrice() {
      const r = await fetch(MAINNET_GRAPHQL, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: `{ object(address: "${LOFI_POOL}") { asMoveObject { contents { json } } } }` }) });
      const sqrt = Number((await r.json()).data?.object?.asMoveObject?.contents?.json?.current_sqrt_price || 0) / 2 ** 64;
      const inSui = sqrt * sqrt, usd = await this.suiPrice();
      return { sui: inSui, usd: inSui * usd };
    },
    // the .sui names (SuiNS, mainnet; the same addresses as on testnet) of a list of addresses, where they have one
    async suinsNames(addrs) {
      const todo = [...new Set(addrs)].filter((a) => !nameCache.has(a));
      if (todo.length) {
        try {
          const r = await fetch(MAINNET_GRAPHQL, { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ query: `{ ${todo.map((a, i) => `a${i}: address(address: ${JSON.stringify(a)}) { defaultNameRecord { domain } }`).join(' ')} }` }) });
          const d = (await r.json()).data || {};
          todo.forEach((a, i) => nameCache.set(a, d[`a${i}`]?.defaultNameRecord?.domain || null));
        } catch {}
      }
      return Object.fromEntries(addrs.map((a) => [a, nameCache.get(a) || null]));
    },
    async board(slug) {
      const id = D.arenas[slug];
      if (id === undefined) return null;
      const { object } = await client.getObject({ objectId: D.registry, include: { json: true } });
      const { dynamicField } = await client.getDynamicField({ parentId: object.json.arenas.id, name: { type: 'u64', bcs: bcs.u64().serialize(id).toBytes() } });
      const a = Arena.parse(dynamicField.value.bcs);
      return { name: a.name, plays: Number(a.plays), top: a.top.map((e) => ({ player: e.player, score: Number(e.score) })) };
    },
    // Cave Tycoon: the player's mine (null if they haven't opened one), and the diggers' board
    async mine(who = address()) {
      if (!who || !D.tycoonPackage) return null;
      const { objects } = await client.listOwnedObjects({ owner: who, type: `${D.tycoonPackage}::tycoon::Mine`, include: { content: true } });
      const o = objects[0];
      if (!o) return null;
      const m = MineBcs.parse(o.content);
      return { id: o.objectId, crystals: Number(m.crystals), mined: Number(m.mined), levels: [...m.levels], lastMs: Number(m.last_ms) };
    },
    // the player's Lofidexes (one, unless two devices made their first save at the same moment), the latest first
    lofimon: !!D.lofimonPackage,
    async lofidexes(who = address()) {
      if (!who || !D.lofimonPackage) return [];
      const { objects } = await client.listOwnedObjects({ owner: who, type: `${D.lofimonPackage}::lofimon::Lofidex`, include: { content: true } });
      return objects.map((o) => {
        const d = LofidexBcs.parse(o.content), of = (k) => d.mons.map((m) => m[k]);
        return { id: o.objectId, saves: Number(d.saves), savedMs: Number(d.saved_ms), kinds: of('kind'), levels: of('level'), xps: of('xp'), caught: of('caught'), seen: d.seen, team: [...d.team], globes: [...d.globes], cupBest: d.cup_best, cupWins: d.cup_wins, duels: d.duels, duelsWon: d.duels_won };
      }).sort((a, b) => b.saves - a.saves || b.savedMs - a.savedMs || (a.id < b.id ? -1 : 1));
    },
    async tycoonBoard() {
      if (!D.tycoon) return [];
      const { object } = await client.getObject({ objectId: D.tycoon, include: { json: true } });
      return (object.json.top || []).map((e) => ({ player: e.player, score: Number(e.mined) }));
    },
    // what the player has kept from Lofiland, soulbound in their wallet: { lantern: { id, number, at } | null, badges: [{ id, name, score }],
    // patrons: [{ id, sui }] }
    async keepsakes(who = address()) {
      if (!who) return { lantern: null, badges: [], patrons: [] };
      const own = async (type) => (await client.listOwnedObjects({ owner: who, type: `${D.packageId}::${type}`, include: { json: true } })).objects.map((o) => ({ id: o.objectId, ...o.json }));
      const [l, b, p] = await Promise.all([own('den::GlowLantern'), own('arena::ArenaBadge'), own('donate::PatronLantern')]);
      return {
        lantern: l[0] ? { id: l[0].id, number: Number(l[0].number), at: Number(l[0].lit_at_ms) } : null,
        badges: b.map((o) => ({ id: o.id, name: o.arena_name, score: Number(o.first_score) })),
        patrons: p.map((o) => ({ id: o.id, sui: Number(o.amount) / 1e9 })),
      };
    },
    async lofiBalance(who = address()) {
      if (!who) return 0n;
      try { return BigInt((await mainnet.getBalance({ owner: who, coinType: LOFI_COIN })).balance.balance); } catch { return 0n; }
    },

    // the wallet's Mystic Yetis on mainnet: [{ id, name, number, image, tier, traits }], rarest first
    async mysticYetis(who = address()) {
      if (!who) return [];
      const gql = async (query) => {
        const r = await fetch(MAINNET_GRAPHQL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) });
        const j = await r.json();
        if (j.errors) throw new Error(j.errors[0]?.message || 'graphql');
        return j.data;
      };
      const q = JSON.stringify;
      const a = (await gql(`{ address(address: ${q(who)}) {
        yetis: objects(filter: { type: ${q(MYSTIC_YETI)} }, first: 50) { nodes { address contents { json } } }
        caps: objects(filter: { type: ${q(KIOSK_CAP)} }, first: 20) { nodes { contents { json } } }
        personal: objects(filter: { type: ${q(PERSONAL_KIOSK_CAP)} }, first: 20) { nodes { contents { json } } }
      } }`))?.address;
      const found = (a?.yetis?.nodes || []).map((n) => n.contents.json);
      const kiosks = [...(a?.caps?.nodes || []).map((n) => n.contents.json.for), ...(a?.personal?.nodes || []).map((n) => n.contents.json.cap?.for)].filter(Boolean);
      if (kiosks.length) {
        const inside = await gql(`{ ${kiosks.map((id, i) => `k${i}: object(address: ${q(id)}) { dynamicFields(first: 50) { nodes { value { ... on MoveObject { contents { type { repr } json } } } } } }`).join('\n')} }`);
        for (const k of Object.values(inside || {}))
          for (const n of k?.dynamicFields?.nodes || []) if (n.value?.contents?.type?.repr === MYSTIC_YETI) found.push(n.value.contents.json);
      }
      return found.map((j) => {
        const traits = Object.fromEntries((j.attributes?.map?.contents || []).map((e) => [e.key, e.value]));
        const tier = Number(String(traits['Rarity Tier'] || '').match(/\d+/)?.[0]) || 1;
        // the image_url on the object points at a host that's gone; the collection's Walrus Site serves them by number
        return { id: j.id, name: j.name || `Mystic Yeti #${j.number}`, number: Number(j.number), image: `https://mysticyetinft.wal.app/images/${j.number}.png`, tier, traits };
      }).sort((x, y) => y.tier - x.tier || x.number - y.number);
    },

    // ------------------------------------------------ writes
    lightWell: () => run((tx) => tx.moveCall({ target: `${D.packageId}::den::light_well`, arguments: [tx.object(D.den), tx.object.clock()] })),

    async postScore(slug, score, round) {
      const a = await attest({ kind: 'score', arena: slug, score, round });
      return run((tx) => tx.moveCall({
        target: `${D.packageId}::arena::submit_score`,
        arguments: [tx.object(D.registry), tx.pure.u64(a.arenaId), tx.pure.u64(a.score), tx.pure.u64(a.nonce), tx.pure.u64(a.expiresMs), tx.pure.vector('u8', sigBytes(a.signature)), tx.object.clock()],
      }));
    },

    async claimPlush(kind) {
      const a = await attest({ kind: 'plush', plush: kind });
      return run((tx) => tx.moveCall({
        target: `${D.plushPackageId}::plush::claim_plush`,
        arguments: [tx.object(D.plushMachine), tx.pure.u8(a.plush), tx.pure.u64(a.nonce), tx.pure.u64(a.expiresMs), tx.pure.vector('u8', sigBytes(a.signature)), tx.object.clock()],
      }));
    },

    openMine: () => run((tx) => tx.moveCall({ target: `${D.tycoonPackage}::tycoon::open_mine`, arguments: [tx.object(D.tycoon), tx.object.clock()] })),
    claimMine: (mineId) => run((tx) => tx.moveCall({ target: `${D.tycoonPackage}::tycoon::claim`, arguments: [tx.object(D.tycoon), tx.object(mineId), tx.object.clock()] })),
    upgradeMine: (mineId, kind) => run((tx) => tx.moveCall({ target: `${D.tycoonPackage}::tycoon::upgrade`, arguments: [tx.object(D.tycoon), tx.object(mineId), tx.pure.u8(kind), tx.object.clock()] })),

    // everything in the Lofidex at once: into the player's own object, or a new one the first time
    saveLofidex: (id, p) => run((tx) => tx.moveCall({
      target: `${D.lofimonPackage}::lofimon::${id ? 'save' : 'open'}`,
      arguments: [...(id ? [tx.object(id)] : []), tx.pure.vector('u8', p.kinds), tx.pure.vector('u8', p.levels), tx.pure.vector('u16', p.xps), tx.pure.vector('u32', p.caught), tx.pure.u32(p.seen), tx.pure.vector('u8', p.team), tx.pure.vector('u32', p.globes),
        tx.pure.u32(p.cupBest), tx.pure.u32(p.cupWins), tx.pure.u32(p.duels), tx.pure.u32(p.duelsWon), tx.object.clock()],
    })),

    gasFree: () => fetch('/api/sponsor').then((r) => r.json()).then((j) => !!j.enabled).catch(() => false),

    // A real gift, on mainnet: `sui` SUI from the player's own wallet straight to Lofi Foundation's
    // address, a plain transfer (no contract in between, nothing for the game to hold). Never
    // sponsored. Returns the mainnet transaction digest.
    async giveOnMainnet(sui) {
      if (isGuest()) throw new Error('a gift needs your own wallet');
      const tx = new Transaction();
      const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(BigInt(Math.round(sui * 1000)) * (MIST / 1000n))]);
      tx.transferObjects([coin], tx.pure.address(D.foundation));
      const res = await kit.signAndExecuteTransaction({ transaction: tx, network: 'mainnet' });
      if (res.FailedTransaction) throw new Error(res.FailedTransaction.status.error?.message || 'the gift did not go through');
      const digest = res.Transaction.digest;
      await mainnet.waitForTransaction({ digest }).catch(() => {});
      return digest;
    },
    // Record a mainnet gift on testnet: the server finds it on mainnet and signs it, the contract
    // checks that and gives the donor a PatronLantern (gas on us). The indexer can lag a few
    // seconds behind a fresh transaction, so a "not found" is asked again.
    async recordGift(digest) {
      let a;
      for (let k = 0; ; k++) {
        try { a = await attest({ kind: 'gift', digest }); break; } catch (e) {
          if (k >= 5 || !/not on mainnet yet/.test(String(e?.message))) throw e;
          await new Promise((r) => setTimeout(r, 2500));
        }
      }
      return run((tx) => tx.moveCall({
        target: `${D.giftPackage}::donate::record_mainnet_gift`,
        arguments: [tx.object(D.mainnetGifts), tx.object(D.registry), tx.pure.u64(a.amount), tx.pure.vector('u8', sigBytes(a.digest)), tx.pure.u64(a.expiresMs), tx.pure.vector('u8', sigBytes(a.signature)), tx.object.clock()],
      }));
    },
  };
}

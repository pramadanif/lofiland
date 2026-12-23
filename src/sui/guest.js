// The Guest Pass: a wallet of Lofiland's own, for anyone without one (or whose
// wallet won't open the park). It is an ordinary Wallet Standard wallet, so dApp
// Kit treats it like the rest, but its key is made in this browser and kept in
// its localStorage. It knows testnet only: nothing worth money can be signed
// with it, and gifts on mainnet still need the player's own wallet. The game
// pays its gas (src/app/api/sponsor). Clearing the browser's data loses it.
import { getWallets, ReadonlyWalletAccount, StandardConnect, StandardEvents, SuiSignTransaction, SuiSignAndExecuteTransaction, SUI_TESTNET_CHAIN } from '@mysten/wallet-standard';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { Transaction } from '@mysten/sui/transactions';
import { toBase64 } from '@mysten/sui/utils';

export const GUEST = 'Lofiland Guest Pass';
const KEY = 'lofiland.guest.v1';
const ICON = `data:image/svg+xml;base64,${btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#2c7be0" d="M0 0h16v16H0z"/><path fill="#fff" d="M4 3h8v2h1v8H3V5h1z"/><path fill="#8fd8ff" d="M5 6h6v4H5z"/><path fill="#1b2336" d="M6 7h1v2H6zM9 7h1v2H9z"/></svg>')}`;

const load = () => { try { const s = localStorage.getItem(KEY); return s ? Ed25519Keypair.fromSecretKey(s) : null; } catch { return null; } };

export function guestWallet(getClient) {
  let kp = load(), account = null;
  const listeners = new Set();
  const features = [SuiSignTransaction, SuiSignAndExecuteTransaction];
  const open = () => {
    account = new ReadonlyWalletAccount({ address: kp.toSuiAddress(), publicKey: kp.getPublicKey().toSuiBytes(), chains: [SUI_TESTNET_CHAIN], features });
  };
  if (kp) open();
  const testnetOnly = (chain) => { if (chain !== SUI_TESTNET_CHAIN) throw new Error('the Guest Pass is for testnet only'); };
  const build = async (transaction) => Transaction.from(await transaction.toJSON()).build({ client: getClient('testnet') });

  return {
    version: '1.0.0',
    name: GUEST,
    icon: ICON,
    chains: [SUI_TESTNET_CHAIN],
    get accounts() { return account ? [account] : []; },
    features: {
      [StandardConnect]: {
        version: '1.0.0',
        connect: async ({ silent } = {}) => {
          if (!account && !silent) {
            kp = load() || new Ed25519Keypair(); // another tab may have made it already
            try { localStorage.setItem(KEY, kp.getSecretKey()); } catch {} // private mode: it lasts until the tab closes
            open();
            for (const fn of listeners) fn({ accounts: [account] });
          }
          return { accounts: account ? [account] : [] };
        },
      },
      [StandardEvents]: { version: '1.0.0', on: (event, fn) => { if (event === 'change') listeners.add(fn); return () => listeners.delete(fn); } },
      [SuiSignTransaction]: {
        version: '2.0.0',
        signTransaction: async ({ transaction, chain }) => { testnetOnly(chain); return kp.signTransaction(await build(transaction)); },
      },
      [SuiSignAndExecuteTransaction]: {
        version: '2.0.0',
        signAndExecuteTransaction: async ({ transaction, chain }) => {
          testnetOnly(chain);
          const { bytes, signature } = await kp.signTransaction(await build(transaction));
          const r = await getClient('testnet').executeTransaction({ transaction: Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)), signatures: [signature], include: { effects: true } });
          const tx = r.Transaction ?? r.FailedTransaction;
          return { bytes, signature, digest: tx.digest, effects: toBase64(tx.effects.bcs) };
        },
      },
    },
  };
}

// for createDAppKit's walletInitializers
export const guestInitializer = { id: 'lofiland-guest', initialize: async ({ getClient }) => ({ unregister: getWallets().register(guestWallet(getClient)) }) };

import Arcade from './Arcade';
import RidePass from './RidePass';
import RideHud from './RideHud';
import AreaBanner from './AreaBanner';
import Chat from './Chat';
import Controls from './Controls';
import GameUI from './GameUI';
import Guide from './Guide';
import Minimap from './Minimap';
import ParkMap from './ParkMap';
import MusicButton from './MusicButton';
import { Prompt, Toast } from './Prompt';
import QuestLog from './QuestLog';
import ShopPanel from './ShopPanel';
import SuiPanel from './SuiPanel';
import DenPass from './DenPass';
import ShareCard from './ShareCard';
import TouchControls from './TouchControls';
import Wallet from './Wallet';

// The in-game HUD. Hidden behind the title screen until START.
export default function Hud() {
  return (
    <>
      <Controls />
      <QuestLog />
      <Guide />
      <Wallet />
      <Minimap />
      <AreaBanner />
      <Prompt />
      <Toast />
      <MusicButton />
      <Chat />
      <GameUI />
      <ShopPanel />
      <SuiPanel />
      <DenPass />
      <ShareCard />
      <TouchControls />
      <Arcade />
      <RidePass />
      <ParkMap />
      <RideHud />
    </>
  );
}

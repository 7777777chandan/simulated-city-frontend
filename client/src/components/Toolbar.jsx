import { Bell, CircleHelp, Moon, Search, Sun, Volume2, VolumeX } from "lucide-react";

export function Toolbar({ isEvening, onToggleEvening, soundEnabled, onToggleSound, activeCount, onOpenAlerts, onOpenSearch, onOpenHelp }) {
  return (
    <div className="toolbar" role="toolbar" aria-label="Dashboard tools">
      <button type="button" className="tool" onClick={onOpenSearch} title="Search commands (Ctrl+K)" aria-label="Search commands">
        <Search size={18} />
      </button>
      <button type="button" className="tool" onClick={onOpenAlerts} title="Alert history" aria-label={`Alert history, ${activeCount} active`}>
        <Bell size={18} />
        {activeCount > 0 && <span className="tool-count">{activeCount}</span>}
      </button>
      <button type="button" className="tool" onClick={onToggleEvening} title={isEvening ? "Switch to day" : "Switch to dusk"} aria-label={isEvening ? "Switch to day" : "Switch to dusk"}>
        {isEvening ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button type="button" className="tool" aria-pressed={soundEnabled} onClick={onToggleSound} title={soundEnabled ? "Mute sounds" : "Turn on sounds"} aria-label={soundEnabled ? "Mute sounds" : "Turn on sounds"}>
        {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
      <button type="button" className="tool" onClick={onOpenHelp} title="Help and shortcuts" aria-label="Help and shortcuts">
        <CircleHelp size={18} />
      </button>
    </div>
  );
}

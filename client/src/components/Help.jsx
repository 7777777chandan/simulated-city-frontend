import { X } from "lucide-react";
import { useDialog } from "../hooks/useMotion";

const SHORTCUTS = [
  ["1 to 4", "Go to a district"],
  ["B", "Add a bus to the selected district"],
  ["T", "Plant trees in the selected district"],
  ["P", "Switch power in the selected district"],
  ["R", "Reset the camera"],
  ["Ctrl K", "Search commands"],
  ["Esc", "Back to the whole city"],
];

export function Help({ onClose }) {
  const ref = useDialog(onClose);
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog help" role="dialog" aria-modal="true" aria-label="Help" ref={ref} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <header className="panel-head">
          <h2>Reading the city</h2>
          <button type="button" className="tool" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        <dl>
          <dt>Windows</dt>
          <dd>The more power a district has, the more windows are lit. In an outage it goes dark.</dd>
          <dt>Cars</dt>
          <dd>Roads fill up and slow down as traffic rises. A jam brings a district to a crawl.</dd>
          <dt>Haze</dt>
          <dd>Smog gathers over a district as pollution rises, and its trees lose their green.</dd>
          <dt>Sky</dt>
          <dd>The sky is clear when the city is happy and greys over when it is not.</dd>
        </dl>
        <h3>Keyboard</h3>
        <table>
          <tbody>
            {SHORTCUTS.map(([k, d]) => (
              <tr key={k}>
                <th scope="row">
                  <kbd>{k}</kbd>
                </th>
                <td>{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

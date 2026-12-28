import { getDistrictAdvice } from "../utils/advisor";
import { getEventInfo, getLevelInfo } from "../utils/levels";

function Reading({ value }) {
  const level = getLevelInfo(value);
  return (
    <td data-level={level.key}>
      <span className="reading">
        <i aria-hidden="true" />
        <b>{value}</b> {level.label}
      </span>
    </td>
  );
}

export function Compare({ districts, onFocus }) {
  return (
    <section className="panel compare" aria-label="Compare districts">
      <header className="panel-head">
        <h2>Compare districts</h2>
      </header>
      <div className="scroll-x">
        <table>
          <thead>
            <tr>
              <th scope="col">District</th>
              <th scope="col">Traffic</th>
              <th scope="col">Power</th>
              <th scope="col">Pollution</th>
              <th scope="col">Status</th>
              <th scope="col">What to do</th>
            </tr>
          </thead>
          <tbody>
            {districts.map((d) => (
              <tr key={d.id}>
                <th scope="row">
                  <button type="button" className="link" onClick={() => onFocus(d.id)}>
                    {d.name}
                  </button>
                </th>
                <Reading value={d.traffic} />
                <Reading value={d.power} />
                <Reading value={d.pollution} />
                <td>{d.activeEvent ? getEventInfo(d.activeEvent.type).label : d.powerOn ? "Normal" : "Power is off"}</td>
                <td>{getDistrictAdvice(d).reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

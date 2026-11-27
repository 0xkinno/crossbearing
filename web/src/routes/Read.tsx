import { Link, useNavigate } from "react-router-dom";
import { RULES } from "@crossbearing/core";
import { useStore } from "../lib/store.ts";
import { Stamp } from "../ui/bits.tsx";
import { DevicePrep } from "../ui/DevicePrep.tsx";
import { useFixes } from "./Voyage.tsx";

/** The deck queue: what to photograph next. */
export default function Read() {
  const { source } = useStore();
  const rows = useFixes();
  const navigate = useNavigate();
  const todo = rows.filter(({ item, fix }) => !item.photoSha || fix.status === "COCKED_HAT" || fix.status === "NO_DATE");
  return (
    <div className="sheet">
      <p className="micro">Take a bearing</p>
      <h1>Which label are you in front of?</h1>
      <DevicePrep />
      {source === "sample" && (
        <p>
          The sample voyage cannot take new photographs. <Link to="/judge#yours">Read a label near you</Link> or <Link to="/join">start your own voyage</Link>.
        </p>
      )}
      <ul className="list">
        {todo.map(({ item, fix }) => (
          <li key={item.id}>
            <button type="button" onClick={() => navigate(`/item/${item.id}`)}>
              <strong>{item.tag}</strong>
              <span>
                {RULES[item.itemClass].name}, {item.location}
              </span>
              <Stamp fix={fix} />
            </button>
          </li>
        ))}
      </ul>
      {todo.length === 0 && <p className="empty">Every item has a photograph and none is disputed.</p>}
    </div>
  );
}

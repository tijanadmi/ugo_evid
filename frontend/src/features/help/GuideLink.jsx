import { Link } from "react-router-dom";
import Icon from "../../ui/Icon";
import "./contractGuide.css";

export default function GuideLink({ section }) {
  // This fixed same-origin destination inherits the tab's sessionStorage login.
  return (
    <Link
      className="guide-context-link"
      to={`/ugovori/uputstvo#${section}`}
      target="_blank"
      rel="opener"
    >
      <Icon name="help" /> Uputstvo (novi tab)
    </Link>
  );
}

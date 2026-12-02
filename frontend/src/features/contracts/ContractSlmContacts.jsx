import { value } from "../../utils/contractFormatting";

export default function ContractSlmContacts({ item }) {
  const contacts = Array.isArray(item.lica_dobavljaca)
    ? item.lica_dobavljaca.filter(
        (person) => Number(person.id_ugo_dob_lica_rola) === 1,
      )
    : item.ime || item.email || item.telefon
      ? [item]
      : [];

  if (!contacts.length) return <span>—</span>;

  return (
    <ul className="contract-slm-contacts" aria-label="SLM lica ugovora">
      {contacts.map((person, index) => (
        <li key={person.id || index}>
          <span>{value(person, "ime")}</span>
          <small>{value(person, "email")}</small>
          <small>{value(person, "telefon")}</small>
        </li>
      ))}
    </ul>
  );
}

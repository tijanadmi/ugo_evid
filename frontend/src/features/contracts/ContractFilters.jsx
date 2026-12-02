export default function ContractFilters({
  supplier,
  responsible,
  onSupplierChange,
  onResponsibleChange,
  onSubmit,
  onClear,
  canClear,
}) {
  return (
    <form
      className="contract-search-filters"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label>
        Dobavljač
        <input
          type="search"
          maxLength={200}
          placeholder="Unesite deo naziva dobavljača"
          value={supplier}
          onChange={(event) => onSupplierChange(event.target.value)}
        />
      </label>
      <label>
        Lice za operativno praćenje
        <input
          type="search"
          maxLength={200}
          placeholder="Ime, prezime ili matični broj"
          value={responsible}
          onChange={(event) => onResponsibleChange(event.target.value)}
        />
      </label>
      <button className="button" type="submit">
        Pretraži
      </button>
      {canClear && (
        <button className="button" type="button" onClick={onClear}>
          Poništi filter
        </button>
      )}
    </form>
  );
}

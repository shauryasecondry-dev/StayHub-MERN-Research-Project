export default function SearchFilters({ values, onChange, categories }) {
  return <section className="search-panel">
    <label className="search-field"><span>Where</span><input aria-label="Location" placeholder="Search destinations or stays" value={values.q} onChange={e => onChange("q", e.target.value)} /></label>
    <label className="search-field"><span>Category</span><select aria-label="Category" value={values.category} onChange={e => onChange("category", e.target.value)}><option value="">All stays</option>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
    <label className="search-field"><span>Max price / night</span><input aria-label="Maximum price" type="number" min="0" placeholder="Any price" value={values.maxPrice} onChange={e => onChange("maxPrice", e.target.value)} /></label>
    <label className="search-field"><span>Sort by</span><select aria-label="Sort by" value={values.sort || "recommended"} onChange={e => onChange("sort", e.target.value)}><option value="recommended">Recommended</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="newest">Newest</option></select></label>
    <button className="search-button" onClick={() => onChange("submit", "")}>Search</button>
  </section>;
}

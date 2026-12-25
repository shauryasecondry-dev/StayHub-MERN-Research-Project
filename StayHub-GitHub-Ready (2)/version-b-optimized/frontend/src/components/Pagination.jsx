export default function Pagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  return <div className="pagination"><button disabled={page<=1} onClick={()=>onPage(page-1)}>← Previous</button><span>Page <b>{page}</b> of {totalPages}</span><button disabled={page>=totalPages} onClick={()=>onPage(page+1)}>Next →</button></div>;
}

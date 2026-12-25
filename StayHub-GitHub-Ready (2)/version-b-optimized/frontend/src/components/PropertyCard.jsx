import { Link } from "react-router-dom";
export default function PropertyCard({ listing, lazy }) {
  return <Link className="property-card" to={`/listings/${listing._id}`}><div className="photo-wrap"><img src={listing.image} alt={listing.title} loading={lazy ? "lazy" : "eager"}/><span className="category-pill">{listing.category}</span></div><div className="property-info"><div className="property-title"><h3>{listing.title}</h3><span>★ {listing.reviews?.length ? (listing.reviews.reduce((s,r)=>s+r.rating,0)/listing.reviews.length).toFixed(1) : "New"}</span></div><p>{listing.location}, {listing.country}</p><strong>₹{Number(listing.price).toLocaleString("en-IN")} <small>/ night</small></strong></div></Link>;
}

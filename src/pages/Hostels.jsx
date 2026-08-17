import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import TopBar from '../components/TopBar';
import { getHostels } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { BEDS_PER_HOSTEL, HOSTELS } from '../data/hostels';
import './Hostels.css';

const ROOM_TYPES = ['Single', 'Double', 'Triple'];
const AMENITIES = ['WiFi', 'Gym', 'Study room', 'Laundry'];

/* The mockup ships with "Double" and "WiFi" pre-ticked but still renders all six
   listings — it's static, so its controls and its results disagree. We start
   unconstrained instead: a catalogue should show the full inventory until the
   student narrows it. */
const INITIAL_FILTERS = {
  owners: ['KIU', 'Partner'],
  minPrice: '',
  maxPrice: '',
  gender: 'Male',
  roomTypes: [],
  amenities: [],
  maxDistance: Infinity,
  hidePrevStay: false,
};

const SORTS = {
  distance: { label: 'Sort: Distance to campus', fn: (a, b) => a.distanceKm - b.distanceKm },
  price: { label: 'Sort: Price low → high', fn: (a, b) => a.price - b.price },
  stayed: { label: 'Sort: Previously stayed', fn: (a, b) => Number(b.prevStay) - Number(a.prevStay) },
};

/** Adds `value` to the list, or removes it when already present. */
function toggle(list, value) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/* The catalogue endpoint isn't built yet, so its payload shape is unconfirmed.
   Accept the plausible spellings and fill the rest with what the card and the
   filters need, the same way toProfile() handles the login response. */
function toHostel(raw, index) {
  const name = raw.name || raw.hostel_name || raw.title || `Hostel ${index + 1}`;
  const gender = raw.gender || raw.gender_restriction || 'Mixed';
  const roomType = raw.room_type || raw.roomType || 'Double';
  const amenities = raw.amenities || raw.facilities || [];
  const owner = raw.owner || (raw.is_partner ? 'Partner' : 'KIU');

  return {
    id: raw.id ?? raw.hostel_id ?? `hostel-${index}`,
    name,
    photoLabel: raw.photo_label || name,
    photoGradient: raw.photo_gradient,
    owner,
    prevStay: Boolean(raw.previously_stayed ?? raw.prevStay),
    distanceKm: Number(raw.distance_km ?? raw.distanceKm ?? 0),
    rating: Number(raw.rating ?? 0),
    note: raw.note || '',
    gender,
    roomType,
    amenities,
    tags: raw.tags || [gender, roomType, ...amenities],
    price: Number(raw.price ?? raw.price_per_semester ?? raw.fee ?? 0),
    action: raw.action || 'Reserve →',
  };
}

export default function Hostels() {
  const { token, signOut } = useAuth();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [sort, setSort] = useState('distance');

  /* 'loading' → 'live' when the API answers, or 'sample' when it can't. The
     endpoint currently 404s, so 'sample' is what you'll see until it ships. */
  const [status, setStatus] = useState('loading');
  const [hostels, setHostels] = useState([]);

  useEffect(() => {
    const controller = new AbortController();

    getHostels({ token, signal: controller.signal })
      .then((list) => {
        setHostels(list.map(toHostel));
        setStatus('live');
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        // An expired token is the one failure the student must act on.
        if (err?.code === 'unauthenticated') {
          signOut();
          return;
        }
        setHostels(HOSTELS);
        setStatus('sample');
      });

    return () => controller.abort();
  }, [token, signOut]);

  const update = (patch) => setFilters((f) => ({ ...f, ...patch }));

  const visible = useMemo(() => {
    const min = Number(filters.minPrice) || 0;
    const max = Number(filters.maxPrice) || Infinity;

    return hostels.filter((h) => {
      if (!filters.owners.includes(h.owner)) return false;
      if (h.price < min || h.price > max) return false;
      if (filters.gender === 'Male' && h.gender !== 'Male') return false;
      if (filters.roomTypes.length && !filters.roomTypes.includes(h.roomType)) return false;
      if (!filters.amenities.every((a) => h.amenities.includes(a))) return false;
      if (h.distanceKm > filters.maxDistance) return false;
      if (filters.hidePrevStay && h.prevStay) return false;
      return true;
    }).sort(SORTS[sort].fn);
  }, [hostels, filters, sort]);

  return (
    <div className="hostels-page">
      <TopBar />

      <div className="app">
        <aside className="side">
          <div className="group">
            <h6>Hostels</h6>
            <span className="item is-active">
              <span className="ic accent" /> Browse all
            </span>
            <span className="item">
              <span className="ic" /> My shortlist <span className="count muted">2</span>
            </span>
            <Link className="item" to="/hostels/my-bookings">
              <span className="ic" /> My bookings <span className="count">1</span>
            </Link>
          </div>

          <div className="group">
            <h6>Last year&apos;s stay</h6>
            <span className="item prev-stay">
              <span className="ic accent" />
              <span>
                Nkrumah · Block A
                <small>Room 89 · 2025/2026</small>
              </span>
            </span>
          </div>
        </aside>

        <main className="main">
          <div className="crumbs">
            Student Portal
            <span className="sep">›</span> Hostels
          </div>

          {status === 'sample' && (
            <div className="returning-banner sample-notice" role="status">
              <div className="ic">⚠️</div>
              <div>
                <h3>Showing sample listings</h3>
                <p>
                  The live hostel catalogue isn&apos;t available right now, so these are
                  example listings. Prices and availability may not be current.
                </p>
              </div>
            </div>
          )}

          <div className="returning-banner">
            <div className="ic">🏠</div>
            <div>
              <h3>Ready to book for 2026/2027 Semester 1?</h3>
              <p>
                As a returning student with valid registration, your booking is unlocked.
                Book fast — international and first-year students are booking now too.
              </p>
            </div>
            <div className="window">
              <div className="k">Window closes</div>
              <b>Fri, 15 May</b>
              <small>31 days remaining</small>
            </div>
          </div>

          <div className="catalogue">
            <aside className="filters">
              <h4>Filters</h4>

              <div className="fg">
                <h6>Type</h6>
                {['KIU', 'Partner'].map((owner) => (
                  <label key={owner}>
                    <input
                      type="checkbox"
                      checked={filters.owners.includes(owner)}
                      onChange={() => update({ owners: toggle(filters.owners, owner) })}
                    />
                    {owner === 'KIU' ? 'KIU-owned' : 'Partner'}
                  </label>
                ))}
              </div>

              <div className="fg">
                <h6>Price UGX</h6>
                <div className="price-row">
                  <input
                    type="number"
                    placeholder="400k"
                    value={filters.minPrice}
                    onChange={(e) => update({ minPrice: e.target.value })}
                  />
                  <input
                    type="number"
                    placeholder="1200k"
                    value={filters.maxPrice}
                    onChange={(e) => update({ maxPrice: e.target.value })}
                  />
                </div>
              </div>

              <div className="fg">
                <h6>Gender</h6>
                {['Male', 'Mixed'].map((g) => (
                  <label key={g}>
                    <input
                      type="radio"
                      name="gender"
                      checked={filters.gender === g}
                      onChange={() => update({ gender: g })}
                    />
                    {g}
                  </label>
                ))}
              </div>

              <div className="fg">
                <h6>Room type</h6>
                {ROOM_TYPES.map((rt) => (
                  <label key={rt}>
                    <input
                      type="checkbox"
                      checked={filters.roomTypes.includes(rt)}
                      onChange={() => update({ roomTypes: toggle(filters.roomTypes, rt) })}
                    />
                    {rt}
                  </label>
                ))}
              </div>

              <div className="fg">
                <h6>Amenities</h6>
                {AMENITIES.map((a) => (
                  <label key={a}>
                    <input
                      type="checkbox"
                      checked={filters.amenities.includes(a)}
                      onChange={() => update({ amenities: toggle(filters.amenities, a) })}
                    />
                    {a}
                  </label>
                ))}
              </div>

              <div className="fg">
                <h6>Distance</h6>
                {[
                  { label: 'Within 500m', value: 0.5 },
                  { label: 'Within 1km', value: 1 },
                  { label: 'Any distance', value: Infinity },
                ].map((d) => (
                  <label key={d.label}>
                    <input
                      type="radio"
                      name="distance"
                      checked={filters.maxDistance === d.value}
                      onChange={() => update({ maxDistance: d.value })}
                    />
                    {d.label}
                  </label>
                ))}
              </div>

              <div className="fg">
                <h6>Preferences</h6>
                <label>
                  <input
                    type="checkbox"
                    checked={filters.hidePrevStay}
                    onChange={(e) => update({ hidePrevStay: e.target.checked })}
                  />
                  Hide previously stayed
                </label>
              </div>

              <button
                type="button"
                className="kiu-cta outline reset"
                onClick={() => setFilters(INITIAL_FILTERS)}
              >
                Reset filters
              </button>
            </aside>

            <div>
              <div className="summary-bar">
                {status === 'loading' ? (
                  <span>Loading hostels…</span>
                ) : (
                  <>
                    <span>
                      <b>{visible.length}</b> hostel{visible.length === 1 ? '' : 's'} match
                    </span>
                    <span>
                      <b>{(visible.length * BEDS_PER_HOSTEL).toLocaleString()}</b> beds
                      available
                    </span>
                  </>
                )}
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  {Object.entries(SORTS).map(([key, { label }]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {status === 'loading' ? (
                <div className="results" aria-busy="true">
                  {Array.from({ length: 4 }, (_, i) => (
                    <div className="card is-skeleton" key={i} aria-hidden="true">
                      <div className="photo" />
                      <div className="body">
                        <div className="line w70" />
                        <div className="line w40" />
                        <div className="line w90" />
                      </div>
                      <div className="foot">
                        <div className="line w30" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : visible.length === 0 ? (
                <p className="empty">
                  No hostels match these filters. Try widening the price range or distance.
                </p>
              ) : (
                <div className="results">
                  {visible.map((h) => (
                    <div className="card" key={h.id}>
                      <div
                        className="photo"
                        style={h.photoGradient ? { background: h.photoGradient } : undefined}
                      >
                        {h.photoLabel}
                        <span className="badge">{h.owner}</span>
                        {h.prevStay && <span className="prev-stay">You stayed here</span>}
                      </div>
                      <div className="body">
                        <h4>{h.name}</h4>
                        <div className="meta">
                          {h.distanceKm} km · ⭐ {h.rating}
                          {h.note && ` · ${h.note}`}
                        </div>
                        <div className="tags">
                          {h.tags.map((t, i) => (
                            <span className={`tag${i === 0 ? ' g' : ''}`} key={t}>
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="foot">
                        <div>
                          <b>UGX {h.price.toLocaleString()}</b>
                          <small>/sem</small>
                        </div>
                        <button
                          type="button"
                          className={`cta${h.action === 'View' ? ' outline' : ''}`}
                        >
                          {h.action}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

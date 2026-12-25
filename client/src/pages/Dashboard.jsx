import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../api/client.js';

const slots = [
  { value: 'morning', label: 'Morning' },
  { value: 'after_breakfast', label: 'After Breakfast' },
  { value: 'after_lunch', label: 'After Lunch' },
  { value: 'after_dinner', label: 'After Dinner' },
];

function today() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// Best guess from the time in India; the user can still change it.
function currentSlot() {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date())
  );
  if (hour >= 4 && hour < 9) return 'morning';
  if (hour >= 9 && hour < 12) return 'after_breakfast';
  if (hour >= 12 && hour < 18) return 'after_lunch';
  return 'after_dinner';
}

function describe(reading) {
  const day =
    reading.reading_date === today()
      ? 'Today'
      : new Date(`${reading.reading_date}T00:00:00`).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
        });
  return `${day}, ${slots.find((s) => s.value === reading.slot)?.label}`;
}

// Rolls the number from its old value to the new one.
function CountUp({ to }) {
  const [shown, setShown] = useState(to);
  const from = useRef(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(to);
      return undefined;
    }
    const start = from.current;
    let began;
    let frame = requestAnimationFrame(function tick(now) {
      began ??= now;
      const t = Math.min((now - began) / 900, 1);
      from.current = Math.round(start + (to - start) * (1 - (1 - t) ** 3));
      setShown(from.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);

  return <strong>{shown}</strong>;
}

// Line chart of recent readings, oldest on the left.
function TrendChart({ data }) {
  const [active, setActive] = useState(null);
  const values = data.map((r) => r.value);
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = data.map((r, i) => ({
    ...r,
    x: 24 + (i * 552) / (data.length - 1),
    y: 140 - ((r.value - min) / range) * 100,
  }));
  const line = points.map((p) => `${p.x},${p.y}`).join(' ');

  const picked = points.find((p) => p.id === active);

  return (
    <>
    <svg className="trend" viewBox="0 0 600 190" role="img"
      aria-label={`Glucose values, oldest to newest: ${values.join(', ')} mg/dL`}>
      <polygon points={`24,160 ${line} 576,160`} />
      <polyline points={line} pathLength="1" />
      {points.map((p) => (
        <g
          key={p.id}
          className={p.id === active ? 'on' : undefined}
          onPointerEnter={() => setActive(p.id)}
          onClick={() => setActive(p.id)}
        >
          <rect x={p.x - 28} y="0" width="56" height="160" />
          <circle cx={p.x} cy={p.y} r="4.5">
            <title>{describe(p)}</title>
          </circle>
          <text x={p.x} y={p.y - 14}>{p.value}</text>
        </g>
      ))}
      <text x="24" y="184" style={{ textAnchor: 'start' }}>
        {describe(data[0])}
      </text>
      <text x="576" y="184" style={{ textAnchor: 'end' }}>
        {describe(data[data.length - 1])}
      </text>
    </svg>
    <p className="trend-caption" aria-live="polite">
      {picked
        ? `${picked.value} mg/dL · ${describe(picked)}`
        : 'Hover or tap a point for details'}
    </p>
    </>
  );
}

function DropIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3s6.5 7 6.5 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3Z" />
      <path d="M8.500 15h2l1.300-3 1.800 5 1.100-2h1" />
    </svg>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();

  const [readings, setReadings] = useState([]);
  const [date, setDate] = useState(today());
  const [slot, setSlot] = useState(currentSlot);
  const [value, setValue] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const valueInput = useRef(null);

  // Newest first: by date, then by time slot within the day.
  const order = (r) => slots.findIndex((s) => s.value === r.slot);
  const sorted = [...readings].sort(
    (a, b) => b.reading_date.localeCompare(a.reading_date) || order(b) - order(a)
  );
  const [latest, previous] = sorted;
  const recent = sorted.slice(0, 10).reverse();
  const change = previous ? latest.value - previous.value : 0;

  async function loadReadings() {
    try {
      const data = await apiRequest('/readings');
      setReadings(data.readings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReadings();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    const payload = {
      reading_date: date,
      slot,
      value: value === '' ? null : Number(value),
    };

    try {
      if (editingId) {
        await apiRequest(`/readings/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setMessage('Reading updated successfully.');
      } else {
        await apiRequest('/readings', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMessage('Reading added successfully.');
      }

      setValue('');
      setEditingId(null);
      setDate(today());
      setSlot(currentSlot());
      valueInput.current?.focus();
      await loadReadings();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(reading) {
    setEditingId(reading.id);
    setDate(reading.reading_date);
    setSlot(reading.slot);
    setValue(String(reading.value));
    setError('');
    setMessage('');
    valueInput.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteReading(id) {
    if (!window.confirm('Are you sure you want to delete this reading?')) {
      return;
    }

    setError('');
    setMessage('');

    try {
      await apiRequest(`/readings/${id}`, { method: 'DELETE' });
      if (id === editingId) cancelEdit();
      setMessage('Reading deleted successfully.');
      await loadReadings();
    } catch (err) {
      setError(err.message);
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setValue('');
    setDate(today());
    setSlot(currentSlot());
    setError('');
    setMessage('');
  }

  return (
    <main className="dashboard">
      <header className="topbar">
        <div className="brand-small">
          <span><DropIcon /></span>
          <strong>Sweety</strong>
        </div>

        <div className="user-area">
          <Link to="/reports" className="back-link">
            Reports
          </Link>

          <span>Hi, {user?.name}</span>

          <button className="logout-button" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>

      <section className="dashboard-content">
        <div className="welcome">
          <div>
            <p className="eyebrow">YOUR HEALTH OVERVIEW</p>
            <h1>Glucose Dashboard</h1>
            <p>Keep track of your daily glucose readings.</p>
          </div>
        </div>

        {latest && (
          <section className="panel latest">
            <p>Latest reading</p>
            <div>
              <CountUp to={latest.value} /> mg/dL
            </div>
            <p>{describe(latest)}</p>
            {previous && (
              <p>
                {change === 0
                  ? 'Same as'
                  : `${Math.abs(change)} mg/dL ${change > 0 ? 'higher' : 'lower'} than`}{' '}
                your previous reading ({describe(previous)})
              </p>
            )}
          </section>
        )}

        <section className="panel form-panel">
          <h2>{editingId ? 'Edit reading' : 'Add a glucose reading'}</h2>

          <p className="panel-description">
            Record your blood glucose level in mg/dL.
          </p>

          <form className="reading-form" onSubmit={handleSubmit} noValidate>
            <label>
              Reading date
              <input
                type="date"
                value={date}
                max={today()}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>

            <label>
              Time slot
              <select value={slot} onChange={(e) => setSlot(e.target.value)}>
                {slots.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Glucose value (mg/dL)
              <input
                ref={valueInput}
                autoFocus
                inputMode="numeric"
                type="number"
                min="40"
                max="600"
                step="1"
                placeholder="e.g. 110"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
              />
            </label>

            <div className="form-actions">
              <button className="primary-button" type="submit">
                {editingId ? 'Save changes' : 'Add reading'}
              </button>

              {editingId && (
                <button
                  className="secondary-button"
                  type="button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {error && <p className="error-message">{error}</p>}
          {message && <p className="success-message">{message}</p>}
        </section>

        {recent.length > 1 && (
          <section className="panel">
            <h2>Recent trend</h2>
            <p className="panel-description">
              Your last {recent.length} readings, in mg/dL.
            </p>
            <TrendChart data={recent} />
          </section>
        )}

        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Your readings</h2>
              <p className="panel-description">
                Your personal glucose history.
              </p>
            </div>

            <span className="count-chip">{readings.length} total</span>
          </div>

          {loading ? (
            <div className="skeleton" role="status" aria-label="Loading readings" />
          ) : readings.length === 0 ? (
            <div className="empty-state">
              <span><DropIcon size={26} /></span>
              <h3>No readings yet</h3>
              <p>Add your first glucose reading to get started.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time slot</th>
                    <th>Glucose value</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {sorted.map((reading) => (
                    <tr key={reading.id}>
                      <td>
                        {new Date(`${reading.reading_date}T00:00:00`).toLocaleDateString(
                          'en-IN',
                          { day: 'numeric', month: 'short', year: 'numeric' }
                        )}
                      </td>
                      <td>
                        {slots.find((s) => s.value === reading.slot)?.label}
                      </td>
                      <td>
                        <strong>{reading.value}</strong> mg/dL
                      </td>
                      <td>
                        <div className="row-actions">
                          <button onClick={() => startEdit(reading)}>
                            Edit
                          </button>
                          <button
                            className="delete-button"
                            onClick={() => deleteReading(reading.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

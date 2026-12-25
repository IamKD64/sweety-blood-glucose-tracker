
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';

function getToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
  }).format(new Date());
}

export default function Reports() {
  const [date, setDate] = useState(getToday());
  const [period, setPeriod] = useState('daily');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadReport() {
    setLoading(true);
    setError('');
    setReport(null);

    try {
      const endpoint = {
        daily: 'daily',
        month: 'month-to-date',
        previous: 'monthly',
      }[period];

      const data = await apiRequest(
        `/reports/${endpoint}?date=${date}`
      );

      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport();
  }, [date, period]);

  const summary = report?.summary;

  const cards = [
    { label: 'Total readings', value: summary?.count ?? 0 },
    { label: 'Highest', value: summary?.highest ?? '—', unit: 'mg/dL' },
    { label: 'Lowest', value: summary?.lowest ?? '—', unit: 'mg/dL' },
    { label: 'Average', value: summary?.average ?? '—', unit: 'mg/dL' },
  ];

  const slotLabels = {
    morning: 'Morning',
    after_breakfast: 'After Breakfast',
    after_lunch: 'After Lunch',
    after_dinner: 'After Dinner',
  };

  return (
    <main className="dashboard">
      <header className="topbar">
        <Link to="/" className="brand-small brand-link">
          <span>♥</span>
          <strong>Sweety</strong>
        </Link>
        <Link to="/" className="back-link">← Dashboard</Link>
      </header>

      <section className="dashboard-content">
        <div className="welcome">
          <div>
            <p className="eyebrow">YOUR HEALTH OVERVIEW</p>
            <h1>Glucose Reports</h1>
            <p>Review your glucose reading summaries.</p>
          </div>
        </div>

        <section className="panel">
          <h2>Choose report period</h2>
          <p className="panel-description">
            Select a date to generate your report.
          </p>

          <div className="report-controls">
            <label>
              Report date
              <input
                type="date"
                value={date}
                max={getToday()}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>

            <label>
              Report type
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              >
                <option value="daily">Daily report</option>
                <option value="month">Month to date</option>
                <option value="previous">Previous full month</option>
              </select>
            </label>

            <button
              className="primary-button"
              onClick={loadReport}
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Refresh report'}
            </button>
          </div>
        </section>

        {error && <p className="error-message">{error}</p>}

        {loading ? (
          <section className="panel">Generating report...</section>
        ) : report && (
          <>
            <section className="report-period panel">
              <h2>
                {period === 'daily'
                  ? `Daily report — ${report.date}`
                  : period === 'month'
                    ? 'Month-to-date report'
                    : 'Previous month report'}
              </h2>
              {period !== 'daily' && (
                <p className="panel-description">
                  {report.start_date} to {report.end_date}
                </p>
              )}
            </section>

            {summary?.count === 0 && (
              <div className="panel empty-state">
                <h3>No readings for this period</h3>
                <p>Try another date or add a reading.</p>
              </div>
            )}

            <section className="summary-grid">
              {cards.map((card) => (
                <article className="summary-card" key={card.label}>
                  <p>{card.label}</p>
                  <strong>{card.value}</strong>
                  {card.unit && <span>{card.unit}</span>}
                </article>
              ))}
            </section>

            {period === 'daily' && (
              <section className="panel">
                <h2>Individual readings</h2>
                {report.readings.length === 0 ? (
                  <div className="empty-state">
                    <span>♥</span>
                    <h3>No readings for this day</h3>
                    <p>Add a reading from your dashboard to see it here.</p>
                    <Link to="/" className="report-dashboard-link">
                      Go to dashboard
                    </Link>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Time slot</th>
                          <th>Glucose value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.readings.map((reading) => (
                          <tr key={reading.id}>
                            <td>{slotLabels[reading.slot]}</td>
                            <td>
                              <strong>{reading.value}</strong> mg/dL
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </section>
    </main>
  );
}

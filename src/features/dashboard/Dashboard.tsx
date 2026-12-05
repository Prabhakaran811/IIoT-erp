import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, FolderKanban, IndianRupee, Receipt, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { customerApi } from "../customers/customerApi";
import { projectApi } from "../projects/projectApi";
import { PROJECT_STATUSES, type Project } from "../projects/projectTypes";
import { invoiceApi } from "../invoices/invoiceApi";
import { billTotals, type Invoice } from "../invoices/invoiceTypes";
import { serviceBillDocumentApi, type BillSummary } from "../serviceBills/serviceBillDocumentApi";
import { formatMoney, getErrorMessage } from "../../utils/helpers";
import "./Dashboard.css";

const monthKey = new Intl.DateTimeFormat("sv-SE", {
  year: "numeric", month: "2-digit", timeZone: "Asia/Kolkata",
});
const monthLabel = new Intl.DateTimeFormat("en-IN", {
  month: "short", year: "numeric", timeZone: "Asia/Kolkata",
});
const axisValue = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const invoiceColor = "#1e5a40";
const projectColors = ["#78b9db", "#f2c94c", "#e7a58a", "#79c59b", "#c6a8e8", "#b9c6c0"];
type TrendSeries = { label: string; color: string; points: { date: string; value: number }[] };

function monthlyTotals(series: TrendSeries[], count: number) {
  const [year, month] = monthKey.format(new Date()).split("-").map(Number);
  const months = new Map<string, { label: string; values: number[] }>();
  for (let offset = count - 1; offset >= 0; offset--) {
    const date = new Date(Date.UTC(year, month - 1 - offset, 1));
    months.set(monthKey.format(date), { label: monthLabel.format(date), values: series.map(() => 0) });
  }
  series.forEach(({ points }, index) => {
    for (const point of points) {
      const date = new Date(point.date);
      if (!Number.isFinite(date.getTime())) continue;
      const bucket = months.get(monthKey.format(date));
      if (bucket) bucket.values[index] += point.value;
    }
  });
  return [...months.values()];
}

function LineChart({ months, series, currency = false }: {
  months: ReturnType<typeof monthlyTotals>;
  series: TrendSeries[];
  currency?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;

    function draw() {
      if (!element || !context) return;
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      const density = window.devicePixelRatio || 1;
      element.width = Math.round(width * density);
      element.height = Math.round(height * density);
      context.scale(density, density);

      const left = 54, right = width - 16, top = 20, bottom = height - 38;
      const max = Math.max(...months.flatMap(({ values }) => values), 1);
      const step = Math.max(1, Math.pow(10, Math.floor(Math.log10(max)) - 1));
      const upper = Math.ceil(max / (4 * step)) * 4 * step;
      const xAt = (index: number) => left + index * (right - left) / (months.length - 1);
      context.font = "12px system-ui";
      context.fillStyle = "#4f6559";
      context.textAlign = "right";
      for (let tick = 0; tick <= 4; tick++) {
        const y = bottom - tick * (bottom - top) / 4;
        context.strokeStyle = "#e1ebe3";
        context.beginPath();
        context.moveTo(left, y);
        context.lineTo(right, y);
        context.stroke();
        const value = upper * tick / 4;
        context.fillText(currency ? `₹${axisValue.format(value / 100)}` : axisValue.format(value), left - 8, y + 4);
      }

      series.forEach(({ color }, seriesIndex) => {
        const points = months.map(({ values }, index) => ({
          x: xAt(index), y: bottom - values[seriesIndex] / upper * (bottom - top),
        }));
        context.beginPath();
        points.forEach(({ x, y }, index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
        context.strokeStyle = color;
        context.lineWidth = 2.5;
        context.setLineDash(seriesIndex ? seriesIndex === 1 ? [7, 4] : [2, 5] : []);
        context.stroke();
        context.setLineDash([]);
        context.fillStyle = color;
        for (const { x, y } of points) {
          context.beginPath();
          context.arc(x, y, 3, 0, 2 * Math.PI);
          context.fill();
        }
      });

      months.forEach(({ label }, index) => {
        const interval = Math.max(1, Math.ceil((months.length - 1) * 42 / (right - left)));
        if ((index % interval === 0 && (index === 0 || index + interval <= months.length - 1)) || index === months.length - 1) {
          context.fillStyle = "#4f6559";
          context.textAlign = index === months.length - 1 ? "right" : "center";
          context.fillText(label.split(" ")[0], xAt(index), bottom + 21);
        }
      });
    }

    const observer = new ResizeObserver(draw);
    observer.observe(element);
    draw();
    return () => observer.disconnect();
  }, [months, series, currency]);

  return (
    <>
      <canvas className="dashboard-chart" ref={canvas} aria-hidden="true" />
      <details className="dashboard-chart-data">
        <summary>View monthly values</summary>
        <table>
          <thead><tr><th scope="col">Month</th>{series.map(({ label }) => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{months.map(({ label, values }) => (
            <tr key={label}><th scope="row">{label}</th>{values.map((value, index) =>
              <td key={series[index].label}>{currency ? formatMoney(value / 100) : value}</td>)}</tr>
          ))}</tbody>
        </table>
      </details>
    </>
  );
}

export default function Dashboard() {
  const [range, setRange] = useState(6);
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<{ customers: number; projects: Project[]; invoices: Invoice[] }>();
  const [error, setError] = useState("");
  const [documents, setDocuments] = useState<{ proformas: Invoice[]; serviceBills: BillSummary[] }>();
  const [documentError, setDocumentError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([customerApi.getAll(), projectApi.getAll(), invoiceApi.getAll()])
      .then(([customers, projects, invoices]) => {
        if (active) setData({
          customers: customers.length,
          projects,
          invoices,
        });
      })
      .catch((reason: unknown) => { if (active) setError(getErrorMessage(reason)); });
    Promise.all([invoiceApi.getAll(true), serviceBillDocumentApi.list()])
      .then(([proformas, serviceBills]) => { if (active) setDocuments({ proformas, serviceBills }); })
      .catch((reason: unknown) => { if (active) setDocumentError(getErrorMessage(reason)); });
    return () => { active = false; };
  }, [attempt]);

  const approved = useMemo(() => data?.invoices.filter((invoice) => invoice.approvalStatus === "Approved") ?? [], [data]);
  const approvedSeries = useMemo<TrendSeries[]>(() => [{
    label: "Approved invoice value", color: invoiceColor,
    points: approved.map((invoice) => ({
      date: invoice.invoiceDate, value: Math.round(billTotals(invoice).grandTotal * 100),
    })),
  }], [approved]);
  const documentSeries = useMemo<TrendSeries[]>(() => documents && data ? [
    { label: "Invoices", color: invoiceColor, points: data.invoices.map(({ invoiceDate }) => ({ date: invoiceDate, value: 1 })) },
    { label: "Proforma invoices", color: "#315b9c", points: documents.proformas.map(({ invoiceDate }) => ({ date: invoiceDate, value: 1 })) },
    { label: "Service bill drafts", color: "#9b570d", points: documents.serviceBills.map(({ billDate }) => ({ date: billDate, value: 1 })) },
  ] : [], [data, documents]);
  const months = useMemo(() => monthlyTotals(approvedSeries, range), [approvedSeries, range]);
  const documentMonths = useMemo(() => monthlyTotals(documentSeries, range), [documentSeries, range]);
  const projectCounts = useMemo(() => {
    const counts = new Map<string, number>(PROJECT_STATUSES.map((status) => [status, 0]));
    for (const { projectStatus } of data?.projects ?? []) {
      const status = counts.has(projectStatus) ? projectStatus : "Other";
      counts.set(status, (counts.get(status) ?? 0) + 1);
    }
    return counts;
  }, [data]);
  const projectTotal = data?.projects.length ?? 0;
  const projectSlices = [...projectCounts].map(([status, count], index) => ({ status, count, color: projectColors[index] }));
  let sliceStart = 0;
  const pieStops = projectSlices.filter(({ count }) => count > 0).map(({ count, color }) => {
    const start = sliceStart;
    sliceStart += count;
    return `${color} ${start / projectTotal * 100}% ${sliceStart / projectTotal * 100}%`;
  });
  function retry() {
    setError("");
    setDocumentError("");
    setAttempt((current) => current + 1);
  }
  const stats = data && [
    { label: "Customers", value: data.customers, path: "/customers", icon: Users },
    { label: "Projects in progress", value: projectCounts.get("In Progress") ?? 0, path: "/projects", icon: FolderKanban },
    { label: "Approved invoices", value: approved.length, path: "/invoices", icon: Receipt },
    { label: "Approved invoice value", value: formatMoney(approved.reduce((total, invoice) =>
      total + Math.round(billTotals(invoice).grandTotal * 100), 0) / 100), path: "/invoices", icon: IndianRupee },
  ];

  return (
    <section className="erp-dashboard" aria-labelledby="dashboard-title">
      <header className="dashboard-header">
        <h1 id="dashboard-title">Dashboard</h1>
        <Link className="dashboard-header-link" to="/invoices">Open invoices <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </header>
      {error ? (
        <div className="dashboard-panel" role="alert">
          <p>Could not load dashboard data. {error}</p>
          <button type="button" onClick={retry}>Retry</button>
        </div>
      ) : !stats ? <p className="dashboard-panel" role="status">Loading dashboard…</p> : (
        <>
          <div className="dashboard-stats">
            {stats.map(({ label, value, path, icon: Icon }, index) => (
              <Link className={`dashboard-stat${index === 3 ? " dashboard-stat--featured" : ""}`} key={label} to={path}>
                <div><Icon size={19} aria-hidden="true" /><ArrowUpRight size={16} aria-hidden="true" /></div>
                <span>{label}</span>
                <strong>{value}</strong>
              </Link>
            ))}
          </div>
          <div className="dashboard-analysis">
          <section className="dashboard-panel dashboard-invoices" aria-labelledby="invoice-trend-title">
            <div className="dashboard-panel-heading">
              <div>
                <h2 id="invoice-trend-title">Approved invoice trend</h2>
                <p>Monthly invoice value including tax · IST</p>
              </div>
              <div className="dashboard-period" role="group" aria-label="Invoice chart period">
                {[6, 12].map((count) => (
                  <button key={count} type="button" aria-pressed={range === count}
                    onClick={() => setRange(count)}>{count} months</button>
                ))}
              </div>
            </div>
            <p className="dashboard-period-total">{formatMoney(months.reduce((sum, month) => sum + month.values[0], 0) / 100)}</p>
            {!months.some(({ values }) => values[0] !== 0) && <p className="dashboard-empty">No approved invoice value in this period.</p>}
            <LineChart months={months} series={approvedSeries} currency />
          </section>
          <section className="dashboard-panel dashboard-projects" aria-labelledby="project-status-title">
            <div className="dashboard-panel-heading">
              <h2 id="project-status-title">Project status</h2>
              <Link to="/projects" aria-label="Open projects"><ArrowUpRight size={19} aria-hidden="true" /></Link>
            </div>
            <p className="dashboard-project-total"><strong>{projectTotal}</strong> total projects</p>
            {projectTotal ? (
              <>
                <div className="dashboard-project-pie" aria-hidden="true" style={{ background: `conic-gradient(${pieStops.join(", ")})` }} />
                <ul className="dashboard-project-legend">
                  {projectSlices.map(({ status, count, color }) => (
                    <li key={status}><span><i aria-hidden="true" style={{ background: color }} />{status}</span><strong>{count}</strong></li>
                  ))}
                </ul>
              </>
            ) : <p className="dashboard-project-empty">No projects recorded yet.</p>}
          </section>
          </div>
          <section className="dashboard-panel" aria-labelledby="document-trend-title">
            <div className="dashboard-panel-heading">
              <div>
                <h2 id="document-trend-title">Billing document activity</h2>
                <p>Document counts by bill date · Last {range} months · IST</p>
              </div>
            </div>
            {documentError ? (
              <div role="alert"><p>{documentError}</p><button type="button" onClick={retry}>Retry</button></div>
            ) : !documents ? <p role="status">Loading billing documents…</p> : (
              <>
                <ul className="dashboard-trend-legend">
                  {documentSeries.map(({ label, color }) => <li key={label}><i aria-hidden="true" style={{ background: color }} />{label}</li>)}
                </ul>
                {!documentMonths.some(({ values }) => values.some(Boolean)) && <p className="dashboard-empty">No billing documents in this period.</p>}
                <LineChart months={documentMonths} series={documentSeries} />
              </>
            )}
          </section>
        </>
      )}
    </section>
  );
}

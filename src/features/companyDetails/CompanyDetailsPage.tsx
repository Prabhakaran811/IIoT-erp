import { useEffect, useState, type FormEvent } from "react";
import { company, type CompanyDetails } from "../../utils/companyDetails";
import { getErrorMessage } from "../../utils/helpers";
import { companyDetailsApi } from "./companyDetailsApi";
import "../customers/CustomerManagement.css";
import "./CompanyDetailsPage.css";

const businessFields = {
  name: "Company name",
  address: "Address",
  pincode: "PIN code",
  phone: "Phone",
  email: "Email",
  gstin: "GSTIN",
  pan: "PAN",
  cin: "CIN",
  state: "State",
  stateCode: "State code",
  jurisdiction: "Jurisdiction",
} satisfies Record<Exclude<keyof CompanyDetails, "bank">, string>;

const bankFields = {
  accountName: "Account holder",
  name: "Bank name",
  accountNo: "Account number",
  branch: "Branch",
  ifsc: "IFSC",
  upi: "UPI ID",
} satisfies Record<keyof CompanyDetails["bank"], string>;

export default function CompanyDetailsPage() {
  const [details, setDetails] = useState<CompanyDetails>();
  const [loaded, setLoaded] = useState(false);
  const [custom, setCustom] = useState(false);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    companyDetailsApi.get().then((saved) => {
      if (!active) return;
      setDetails(saved ?? company);
      setCustom(saved !== null);
    }).catch((reason: unknown) => {
      if (active) setError(getErrorMessage(reason));
    }).finally(() => {
      if (active) setLoaded(true);
    });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!details || !key || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      setDetails(await companyDetailsApi.save(details, key));
      setCustom(true);
      setNotice("Company details saved.");
      setKey("");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (!key || busy || !window.confirm("Restore the original company details on billing documents?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await companyDetailsApi.reset(key);
      setDetails(company);
      setCustom(false);
      setNotice("Original company details restored.");
      setKey("");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cm-page">
      <div className="cm-header">
        <div>
          <h2>Company Details</h2>
          <p>Manage seller and bank details used in billing document previews and PDFs.</p>
        </div>
      </div>
      {!loaded && <div className="cm-state" role="status">Loading company details…</div>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {details && (
        <form className="cm-card company-details-form" onSubmit={submit}>
          <fieldset disabled={busy}>
            <legend>Company information</legend>
            <div className="company-details-grid">
              {(Object.keys(businessFields) as (keyof typeof businessFields)[]).map((field) => (
                <label className="cm-field" key={field}>
                  {businessFields[field]}
                  <input required={field === "name" || field === "address"}
                    type={field === "email" ? "email" : "text"} value={details[field]}
                    onChange={(event) => setDetails({ ...details, [field]: event.target.value })} />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset disabled={busy}>
            <legend>Bank details</legend>
            <div className="company-details-grid">
              {(Object.keys(bankFields) as (keyof typeof bankFields)[]).map((field) => (
                <label className="cm-field" key={field}>
                  {bankFields[field]}
                  <input value={details.bank[field]} onChange={(event) => setDetails({
                    ...details, bank: { ...details.bank, [field]: event.target.value },
                  })} />
                </label>
              ))}
            </div>
          </fieldset>
          <label className="cm-field company-details-key">
            Company details admin key
            <input type="password" autoComplete="off" value={key} required disabled={busy}
              onChange={(event) => setKey(event.target.value)} />
          </label>
          <div className="company-details-actions">
            <button className="cm-btn primary" disabled={busy || !key}>Save company details</button>
            {custom && <button type="button" className="cm-btn ghost" disabled={busy || !key}
              onClick={() => void reset()}>Restore defaults</button>}
          </div>
        </form>
      )}
    </div>
  );
}

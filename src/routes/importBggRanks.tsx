import { useState } from "react";
import type { components } from "../apischema";
import { apiBaseUrl } from "../functions/apiBaseService";

type ImportSummary = components["schemas"]["ImportSummary"];

const SUMMARY_FIELDS: { key: keyof ImportSummary; label: string }[] = [
  { key: "csv_file", label: "CSV file" },
  { key: "total_rows", label: "Total rows" },
  { key: "created", label: "Created" },
  { key: "updated", label: "Updated" },
  { key: "skipped_unranked", label: "Skipped (unranked)" },
  { key: "skipped_malformed", label: "Skipped (malformed)" },
  { key: "duplicate_rows", label: "Duplicate rows" },
];

export default function ImportBggRanks() {
  const [file, setFile] = useState<File | null>(null);
  const [includeUnranked, setIncludeUnranked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file || submitting) return;

    setSubmitting(true);
    setError(null);
    setSummary(null);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch(
        `${apiBaseUrl}/boardgames/import/${includeUnranked ? "?include_unranked=true" : ""}`,
        { method: "POST", body },
      );
      const data = await response.json();

      if (!response.ok) {
        setError(
          typeof data?.detail === "string"
            ? data.detail
            : `Import failed (${response.status})`,
        );
      } else {
        setSummary(data as ImportSummary);
      }
    } catch {
      setError("Upload failed — could not reach the API.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-4">
      <title>Import BGG ranks</title>

      <h1 className="text-2xl">Import BGG ranks</h1>

      <p className="text-sm opacity-80">
        Upload the BoardGameGeek ranks data dump as a zip archive. It must
        contain a <code>boardgames_ranks*.csv</code> with the expected columns.
        Afterwards run the XML scraper to fill in the remaining fields and{" "}
        <code>build_graphs</code> to refresh the pattern graphs.
      </p>

      <form onSubmit={handleSubmit} className="bg-base-200 rounded-md p-4 space-y-3">
        <input
          type="file"
          accept=".zip"
          className="file-input file-input-bordered w-full"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />

        <label className="label cursor-pointer justify-start gap-2">
          <input
            type="checkbox"
            className="checkbox checkbox-sm"
            checked={includeUnranked}
            onChange={(event) => setIncludeUnranked(event.target.checked)}
          />
          <span className="label-text">
            Also import games without a rank (rank 0)
          </span>
        </label>

        <div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!file || submitting}
          >
            {submitting ? (
              <>
                <span className="loading loading-spinner loading-xs"></span>
                Uploading…
              </>
            ) : (
              "Upload"
            )}
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="alert alert-error">
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <div className="bg-base-200 rounded-md p-4">
          <h2 className="text-lg font-semibold mb-2">Import complete</h2>
          <table className="table table-sm">
            <tbody>
              {SUMMARY_FIELDS.map(({ key, label }) => (
                <tr key={key}>
                  <td className="opacity-70">{label}</td>
                  <td className="font-semibold">{String(summary[key])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

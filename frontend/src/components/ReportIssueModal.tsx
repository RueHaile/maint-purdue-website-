import { useState, type FormEvent } from "react";
import { apiClient } from "../api/client";
import { useAuth } from "../context/AuthContext";

interface ReportIssueModalProps {
    equipmentId: string;
    onClose: () => void;
    onSuccess: () => void;
}

const FREQUENCY_OPTIONS = [
    { value: "RARE", label: "Rare" },
    { value: "OCCASIONAL", label: "Occasional" },
    { value: "FREQUENT", label: "Frequent" },
    { value: "CONSTANT", label: "Constant" },
] as const;

const todayISO = () => new Date().toISOString().slice(0, 10);

function ReportIssueModal({ equipmentId, onClose, onSuccess }: ReportIssueModalProps) {
    const { user } = useAuth();

    const [issueDescription, setIssueDescription] = useState("");
    const [reportedBy, setReportedBy] = useState(user?.name || user?.email || "");
    const [reportedDate, setReportedDate] = useState(todayISO());
    const [frequency, setFrequency] = useState<(typeof FREQUENCY_OPTIONS)[number]["value"]>("OCCASIONAL");
    const [stillUsable, setStillUsable] = useState(true);
    const [notes, setNotes] = useState("");
    const [flagStatus, setFlagStatus] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        try {
            await apiClient.post(`/equipment/${equipmentId}/issue-reports`, {
                issueDescription,
                reportedBy,
                reportedDate,
                frequency,
                stillUsable,
                notes: notes || undefined,
                flagStatus,
            });
            onSuccess();
            onClose();
        } catch (err) {
            console.error(err);
            setError("Failed to submit issue report. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Report Intermittent Issue</h3>
                    <button type="button" className="modal-close-button" onClick={onClose} aria-label="Close">
                        &times;
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="modal-field">
                        <label htmlFor="issue-desc">Issue Description</label>
                        <textarea
                            id="issue-desc"
                            rows={3}
                            value={issueDescription}
                            onChange={(e) => setIssueDescription(e.target.value)}
                            required
                        />
                    </div>

                    <div className="modal-field">
                        <label htmlFor="issue-by">Reported By</label>
                        <input
                            id="issue-by"
                            type="text"
                            value={reportedBy}
                            onChange={(e) => setReportedBy(e.target.value)}
                            required
                        />
                    </div>

                    <div className="modal-field">
                        <label htmlFor="issue-date">Date</label>
                        <input
                            id="issue-date"
                            type="date"
                            value={reportedDate}
                            onChange={(e) => setReportedDate(e.target.value)}
                            required
                        />
                    </div>

                    <div className="modal-field">
                        <label htmlFor="issue-frequency">Frequency</label>
                        <select
                            id="issue-frequency"
                            value={frequency}
                            onChange={(e) => setFrequency(e.target.value as typeof frequency)}
                        >
                            {FREQUENCY_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="modal-field">
                        <label htmlFor="issue-usable">Can the machine still be used?</label>
                        <select
                            id="issue-usable"
                            value={stillUsable ? "yes" : "no"}
                            onChange={(e) => setStillUsable(e.target.value === "yes")}
                        >
                            <option value="yes">Yes</option>
                            <option value="no">No</option>
                        </select>
                    </div>

                    <div className="modal-field">
                        <label htmlFor="issue-notes">Notes</label>
                        <textarea id="issue-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
                    </div>

                    <div className="modal-field">
                        <label htmlFor="issue-flag">
                            <input
                                id="issue-flag"
                                type="checkbox"
                                checked={flagStatus}
                                onChange={(e) => setFlagStatus(e.target.checked)}
                                style={{ marginRight: 8 }}
                            />
                            Flag equipment as Yellow / Needs Attention
                        </label>
                    </div>

                    {error && <p className="discord-notify-feedback error">{error}</p>}

                    <div className="modal-actions">
                        <button type="submit" disabled={submitting}>
                            {submitting ? "Submitting..." : "Report Issue"}
                        </button>
                        <button type="button" onClick={onClose} disabled={submitting}>
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ReportIssueModal;

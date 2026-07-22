import { useState, type FormEvent } from "react";
import { apiClient } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { COLOR_LABEL, type StatusColor } from "../utils/statusColor";

interface UpdateStatusModelProps {
    equipmentId: string;
    onClose: () => void;
    onSuccess: () => void;
}

const COLORS: StatusColor[] = ["GREEN", "YELLOW", "RED"];

const todayISO = () => new Date().toISOString().slice(0, 10);

function UpdateStatusModel({ equipmentId, onClose, onSuccess }: UpdateStatusModelProps) {
    const { user } = useAuth();

    const [color, setColor] = useState<StatusColor | null>(null);
    const [reason, setReason] = useState("");
    const [reportedBy, setReportedBy] = useState(user?.name || user?.email || "");
    const [statusDate, setStatusDate] = useState(todayISO());
    const [notes, setNotes] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!color) {
            setError("Please select a status.");
            return;
        }
        setSubmitting(true);
        setError(null);
        try {
            await apiClient.post(`/equipment/${equipmentId}/status`, {
                color,
                reason,
                reportedBy,
                statusDate,
                notes: notes || undefined,
            });
            onSuccess();
            onClose();
        } catch (err) {
            console.error(err);
            setError("Failed to update status. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="model-overlay" onClick={onClose}>
            <div className="model-content" onClick={(e) => e.stopPropagation()}>
                <div className="model-header">
                    <h3>Update Status</h3>
                    <button type="button" className="model-close-button" onClick={onClose} aria-label="Close">
                        &times;
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="model-field">
                        <label>Status</label>
                        <div className="status-color-choices">
                            {COLORS.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    className={`status-color-choice ${c.toLowerCase()} ${color === c ? "selected" : ""}`}
                                    onClick={() => setColor(c)}
                                >
                                    {COLOR_LABEL[c]}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="model-field">
                        <label htmlFor="status-reason">Reason</label>
                        <input
                            id="status-reason"
                            type="text"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            required
                        />
                    </div>

                    <div className="model-field">
                        <label htmlFor="status-by">Reported By</label>
                        <input
                            id="status-by"
                            type="text"
                            value={reportedBy}
                            onChange={(e) => setReportedBy(e.target.value)}
                            required
                        />
                    </div>

                    <div className="model-field">
                        <label htmlFor="status-date">Date</label>
                        <input
                            id="status-date"
                            type="date"
                            value={statusDate}
                            onChange={(e) => setStatusDate(e.target.value)}
                            required
                        />
                    </div>

                    <div className="model-field">
                        <label htmlFor="status-notes">Notes</label>
                        <textarea
                            id="status-notes"
                            rows={2}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>

                    {error && <p className="discord-notify-feedback error">{error}</p>}

                    <div className="model-actions">
                        <button type="submit" disabled={submitting}>
                            {submitting ? "Saving..." : "Update Status"}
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

export default UpdateStatusModel;

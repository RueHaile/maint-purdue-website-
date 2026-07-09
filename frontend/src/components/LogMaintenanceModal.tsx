import { useState, type FormEvent } from "react";
import { apiClient } from "../api/client";
import { useAuth } from "../context/AuthContext";

interface MaintenanceConfigOption {
    id: string;
    configName: string;
}

interface LogMaintenanceModalProps {
    equipmentId: string;
    configs: MaintenanceConfigOption[];
    onClose: () => void;
    onSuccess: () => void;
}

const todayISO = () => new Date().toISOString().slice(0, 10);

function LogMaintenanceModal({ equipmentId, configs, onClose, onSuccess }: LogMaintenanceModalProps) {
    const { user } = useAuth();

    const [configId, setConfigId] = useState<string>("");
    const [workPerformed, setWorkPerformed] = useState("");
    const [performedBy, setPerformedBy] = useState(user?.name || user?.email || "");
    const [maintenanceDate, setMaintenanceDate] = useState(todayISO());
    const [notes, setNotes] = useState("");
    const [partsUsed, setPartsUsed] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        try {
            await apiClient.post(`/equipment/${equipmentId}/maintenance-logs`, {
                configId: configId || null,
                workPerformed,
                performedBy,
                maintenanceDate,
                notes: notes || undefined,
                partsUsed: partsUsed
                    .split(",")
                    .map((p) => p.trim())
                    .filter(Boolean),
            });
            onSuccess();
            onClose();
        } catch (err) {
            console.error(err);
            setError("Failed to log maintenance. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Log Maintenance</h3>
                    <button type="button" className="modal-close-button" onClick={onClose} aria-label="Close">
                        &times;
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="modal-field">
                        <label htmlFor="log-config">Maintenance Task</label>
                        <select id="log-config" value={configId} onChange={(e) => setConfigId(e.target.value)}>
                            <option value="">General maintenance (not tied to a schedule)</option>
                            {configs.map((config) => (
                                <option key={config.id} value={config.id}>
                                    {config.configName}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="modal-field">
                        <label htmlFor="log-work">Maintenance Performed</label>
                        <textarea
                            id="log-work"
                            rows={3}
                            value={workPerformed}
                            onChange={(e) => setWorkPerformed(e.target.value)}
                            required
                        />
                    </div>

                    <div className="modal-field">
                        <label htmlFor="log-by">Performed By</label>
                        <input
                            id="log-by"
                            type="text"
                            value={performedBy}
                            onChange={(e) => setPerformedBy(e.target.value)}
                            required
                        />
                    </div>

                    <div className="modal-field">
                        <label htmlFor="log-date">Date</label>
                        <input
                            id="log-date"
                            type="date"
                            value={maintenanceDate}
                            onChange={(e) => setMaintenanceDate(e.target.value)}
                            required
                        />
                    </div>

                    <div className="modal-field">
                        <label htmlFor="log-notes">Notes</label>
                        <textarea id="log-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
                    </div>

                    <div className="modal-field">
                        <label htmlFor="log-parts">Parts Used (optional, comma-separated)</label>
                        <input
                            id="log-parts"
                            type="text"
                            value={partsUsed}
                            onChange={(e) => setPartsUsed(e.target.value)}
                            placeholder="e.g. Nozzle O-ring, Belt"
                        />
                    </div>

                    {error && <p className="discord-notify-feedback error">{error}</p>}

                    <div className="modal-actions">
                        <button type="submit" disabled={submitting}>
                            {submitting ? "Saving..." : "Log Maintenance"}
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

export default LogMaintenanceModal;

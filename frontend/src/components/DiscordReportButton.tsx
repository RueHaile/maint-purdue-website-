import { useState } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

type Variant = 'maintainer' | 'peer_mentor';

const MACHINE_STATUS_OPTIONS = ['Working', 'Out of order', 'Down'] as const;

const VARIANT_CONFIG: Record<Variant, { label: string; title: string; endpoint: string; className: string }> = {
    maintainer: {
        label: 'Discord Maintainer',
        title: 'Send Maintainer Report',
        endpoint: '/discord/maintainer-report',
        className: 'discord-maintainer-button',
    },
    peer_mentor: {
        label: 'Discord Peer Mentor',
        title: 'Send Peer Mentor Report',
        endpoint: '/discord/peer-mentor-report',
        className: 'discord-peer-mentor-button',
    },
};

function DiscordReportButton({ variant }: { variant: Variant }) {
    const { user } = useAuth();
    const config = VARIANT_CONFIG[variant];

    const [open, setOpen] = useState(false);
    const [lab, setLab] = useState('');
    const [date, setDate] = useState('');
    const [name, setName] = useState(user?.name || user?.email || '');
    const [machine, setMachine] = useState('');
    const [maintenanceDone, setMaintenanceDone] = useState('');
    const [machineStatus, setMachineStatus] = useState('');
    const [sending, setSending] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const resetForm = () => {
        setLab('');
        setDate('');
        setName(user?.name || user?.email || '');
        setMachine('');
        setMaintenanceDone('');
        setMachineStatus('');
    };

    const handleClose = () => {
        setOpen(false);
        setFeedback(null);
        resetForm();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (variant === 'maintainer' && !machineStatus) {
            setFeedback({ type: 'error', text: 'Please select a machine status.' });
            return;
        }

        setSending(true);
        setFeedback(null);
        try {
            const payload =
                variant === 'maintainer'
                    ? { lab, date, name, machine, machineStatus }
                    : { lab, date, name, machine, maintenanceDone };

            await apiClient.post(config.endpoint, payload);
            setFeedback({ type: 'success', text: 'Report sent successfully.' });
            resetForm();
            setOpen(false);
        } catch (err) {
            console.error(err);
            setFeedback({ type: 'error', text: 'Failed to send report. Please try again.' });
        } finally {
            setSending(false);
        }
    };

    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className={config.className}>
                {config.label}
            </button>

            {open && (
                <div className="modal-overlay" onClick={handleClose}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{config.title}</h3>
                            <button
                                type="button"
                                className="modal-close-button"
                                onClick={handleClose}
                                aria-label="Close"
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="modal-field">
                                <label htmlFor={`${variant}-lab`}>Lab</label>
                                <input
                                    id={`${variant}-lab`}
                                    type="text"
                                    value={lab}
                                    onChange={(e) => setLab(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="modal-field">
                                <label htmlFor={`${variant}-date`}>Date</label>
                                <input
                                    id={`${variant}-date`}
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="modal-field">
                                <label htmlFor={`${variant}-name`}>Name of person submitting the report</label>
                                <input
                                    id={`${variant}-name`}
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="modal-field">
                                <label htmlFor={`${variant}-machine`}>Machine</label>
                                <input
                                    id={`${variant}-machine`}
                                    type="text"
                                    value={machine}
                                    onChange={(e) => setMachine(e.target.value)}
                                    required
                                />
                            </div>

                            {variant === 'peer_mentor' ? (
                                <div className="modal-field">
                                    <label htmlFor={`${variant}-maintenance-done`}>Maintenance done</label>
                                    <textarea
                                        id={`${variant}-maintenance-done`}
                                        rows={3}
                                        value={maintenanceDone}
                                        onChange={(e) => setMaintenanceDone(e.target.value)}
                                        required
                                    />
                                </div>
                            ) : (
                                <div className="modal-field">
                                    <label htmlFor={`${variant}-machine-status`}>Machine status</label>
                                    <select
                                        id={`${variant}-machine-status`}
                                        value={machineStatus}
                                        onChange={(e) => setMachineStatus(e.target.value)}
                                        required
                                    >
                                        <option value="" disabled>Select status</option>
                                        {MACHINE_STATUS_OPTIONS.map((status) => (
                                            <option key={status} value={status}>{status}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {feedback && (
                                <p className={feedback.type === 'success' ? 'discord-notify-feedback success' : 'discord-notify-feedback error'}>
                                    {feedback.text}
                                </p>
                            )}

                            <div className="modal-actions">
                                <button type="submit" disabled={sending}>
                                    {sending ? 'Sending...' : 'Submit'}
                                </button>
                                <button type="button" onClick={handleClose} disabled={sending}>
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}

export default DiscordReportButton;

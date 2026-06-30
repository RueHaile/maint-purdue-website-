import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface EquipmentOption {
    id: string;
    equipmentName: string;
    operationStatus: string;
}

interface LabOption {
    id: string;
    name: string;
    equipment: EquipmentOption[];
}

interface ApiData {
    labs: LabOption[];
}

function DiscordHeaderButton() {
    const { user } = useAuth();
    const [open, setOpen] = useState(false);
    const [labs, setLabs] = useState<LabOption[]>([]);
    const [labId, setLabId] = useState('');
    const [equipmentId, setEquipmentId] = useState('');
    const [scheduledFor, setScheduledFor] = useState('');
    const [note, setNote] = useState('');
    const [sending, setSending] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        apiClient.get<ApiData>('/')
            .then((res) => setLabs(res.data.labs || []))
            .catch((err) => console.error(err));
    }, [open]);

    if (user?.role !== 'ADMIN' && user?.role !== 'PEER_MENTOR') {
        return null;
    }

    const selectedLab = labs.find((lab) => lab.id === labId);
    const equipmentOptions = selectedLab?.equipment || [];

    const resetForm = () => {
        setLabId('');
        setEquipmentId('');
        setScheduledFor('');
        setNote('');
    };

    const handleClose = () => {
        setOpen(false);
        setFeedback(null);
        resetForm();
    };

    const handleSend = async () => {
        const lab = labs.find((l) => l.id === labId);
        const equipment = equipmentOptions.find((e) => e.id === equipmentId);

        if (!lab || !equipment) {
            setFeedback('Please select a lab and equipment.');
            return;
        }

        setSending(true);
        setFeedback(null);
        try {
            await apiClient.post('/discord/notify-lab', {
                labName: lab.name,
                machineName: equipment.equipmentName,
                status: equipment.operationStatus,
                reportedBy: user?.name || user?.email,
                note,
                scheduledFor,
            });
            setFeedback('Notification sent.');
            resetForm();
            setOpen(false);
        } catch (err) {
            console.error(err);
            setFeedback('Failed to send notification.');
        } finally {
            setSending(false);
        }
    };

    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className="discord-header-button">
                Discord
            </button>

            {open && (
                <div className="modal-overlay" onClick={handleClose}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <h3>Send Discord Notification</h3>

                        <div className="modal-field">
                            <label htmlFor="discord-lab">Lab</label>
                            <select
                                id="discord-lab"
                                value={labId}
                                onChange={(e) => {
                                    setLabId(e.target.value);
                                    setEquipmentId('');
                                }}
                            >
                                <option value="" disabled>Select a lab</option>
                                {labs.map((lab) => (
                                    <option key={lab.id} value={lab.id}>{lab.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="modal-field">
                            <label htmlFor="discord-equipment">Equipment</label>
                            <select
                                id="discord-equipment"
                                value={equipmentId}
                                onChange={(e) => setEquipmentId(e.target.value)}
                                disabled={!labId}
                            >
                                <option value="" disabled>Select equipment</option>
                                {equipmentOptions.map((item) => (
                                    <option key={item.id} value={item.id}>{item.equipmentName}</option>
                                ))}
                            </select>
                        </div>

                        <div className="modal-field">
                            <label htmlFor="discord-datetime">Date &amp; time</label>
                            <input
                                id="discord-datetime"
                                type="datetime-local"
                                value={scheduledFor}
                                onChange={(e) => setScheduledFor(e.target.value)}
                            />
                        </div>

                        <div className="modal-field">
                            <label htmlFor="discord-note">Note</label>
                            <textarea
                                id="discord-note"
                                rows={3}
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="Optional note..."
                            />
                        </div>

                        {feedback && <p className="discord-notify-feedback">{feedback}</p>}

                        <div className="modal-actions">
                            <button type="button" onClick={handleSend} disabled={sending}>
                                {sending ? 'Sending...' : 'Send'}
                            </button>
                            <button type="button" onClick={handleClose} disabled={sending}>
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default DiscordHeaderButton;

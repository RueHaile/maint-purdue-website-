import { useState } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface DiscordNotifyButtonProps {
    machineName: string;
    status: string;
    labName: string;
}

function DiscordNotifyButton({ machineName, status, labName }: DiscordNotifyButtonProps) {
    const { user } = useAuth();
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState('');
    const [sending, setSending] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    if (user?.role !== 'ADMIN' && user?.role !== 'PEER_MENTOR') {
        return null;
    }

    const handleSend = async () => {
        setSending(true);
        setFeedback(null);
        try {
            await apiClient.post('/discord/notify-lab', {
                machineName,
                status,
                labName,
                reportedBy: user?.name || user?.email,
                note,
            });
            setFeedback('Notification sent.');
            setNote('');
            setOpen(false);
        } catch (err) {
            console.error(err);
            setFeedback('Failed to send notification.');
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="discord-notify">
            <button type="button" onClick={() => setOpen((prev) => !prev)}>
                Notify Discord
            </button>

            {open && (
                <div className="discord-notify-panel">
                    <textarea
                        placeholder="Optional note..."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={2}
                    />
                    <div className="discord-notify-actions">
                        <button type="button" onClick={handleSend} disabled={sending}>
                            {sending ? 'Sending...' : 'Send'}
                        </button>
                        <button type="button" onClick={() => setOpen(false)} disabled={sending}>
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {feedback && <p className="discord-notify-feedback">{feedback}</p>}
        </div>
    );
}

export default DiscordNotifyButton;

import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import AppBanner from '../components/AppBanner';
import Sidebar from '../components/Sidebar';
import PeerMentorFormEditor from '../components/PeerMentorFormEditor';
import apiClient from '../api/client';
import { pageShell, pageBody, card, input, label as lbl, btnPrimary, h1, muted } from '../styles/ui';

interface LabOption {
    id: string;
    name: string;
}

interface ApiData {
    labs: LabOption[];
}

interface SettingsData {
    globalStatusWebhookUrl: string;
}

function Settings() {
    const [labs, setLabs] = useState<LabOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [globalStatusWebhookUrl, setGlobalStatusWebhookUrl] = useState('');

    useEffect(() => {
        document.title = 'Settings';
        Promise.all([
            apiClient.get<ApiData>('/api').then(res => setLabs(res.data.labs || [])),
            apiClient.get<SettingsData>('/api/settings').then(res => setGlobalStatusWebhookUrl(res.data.globalStatusWebhookUrl)),
        ])
            .catch((err) => {
                console.error(err);
                toast.error('Failed to load settings');
            })
            .finally(() => setLoading(false));
    }, []);

    const handleSave = () => {
        setSaving(true);
        toast.promise(
            apiClient.patch<SettingsData>('/api/settings', { globalStatusWebhookUrl: globalStatusWebhookUrl.trim() }),
            {
                loading: 'Saving...',
                success: 'Settings saved',
                error: (err) => err?.response?.data?.error ?? 'Failed to save settings',
            }
        ).finally(() => setSaving(false));
    };

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading...</div>;

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <Sidebar labs={labs} />

                <div className="flex-1 flex flex-col gap-4 min-w-0">
                    <div>
                        <h2 className={h1}>Settings</h2>
                        <p className={`${muted} mt-1`}>
                            App-wide settings that aren't tied to any single lab.
                        </p>
                    </div>

                    <form className={`${card} max-w-2xl flex flex-col gap-6`} onSubmit={(e) => e.preventDefault()}>
                        <div className="flex flex-col gap-2">
                            <div>
                                <label htmlFor="globalStatusWebhookUrl" className={lbl}>Global Status Webhook URL</label>
                                <input
                                    type="text"
                                    id="globalStatusWebhookUrl"
                                    placeholder="https://discord.com/api/webhooks/..."
                                    value={globalStatusWebhookUrl}
                                    onChange={e => setGlobalStatusWebhookUrl(e.target.value)}
                                    className={input}
                                />
                            </div>
                            <p className={muted}>
                                Receives a real-time ping whenever any equipment's status changes, plus one daily
                                status rollup across every lab.
                            </p>
                        </div>

                        <button type="button" className={`${btnPrimary} self-start`} onClick={handleSave} disabled={saving}>
                            {saving ? 'Saving...' : 'Save'}
                        </button>
                    </form>

                    <PeerMentorFormEditor />

                    <Toaster position='bottom-center' />
                </div>
            </div>
        </div>
    );
}

export default Settings;

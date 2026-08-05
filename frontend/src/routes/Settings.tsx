import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import '../App.css';
import AppBanner from '../components/AppBanner';
import Sidebar from '../components/Sidebar';
import apiClient from '../api/client';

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

    if (loading) return <div className="loading">Loading...</div>;

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <Sidebar labs={labs} />

                <div className="add">
                    <div className="add-header">
                        <h2>Settings</h2>
                        <p className="add-subtitle">
                            App-wide settings that aren't tied to any single lab.
                        </p>
                    </div>

                    <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
                        <div className="add-form-section">
                            <div className="form-field">
                                <label htmlFor="globalStatusWebhookUrl">Global Status Webhook URL</label>
                                <input
                                    type="text"
                                    id="globalStatusWebhookUrl"
                                    placeholder="https://discord.com/api/webhooks/..."
                                    value={globalStatusWebhookUrl}
                                    onChange={e => setGlobalStatusWebhookUrl(e.target.value)}
                                />
                            </div>
                            <p className="add-form-section-hint">
                                Receives a real-time ping whenever any equipment's status changes, plus one daily
                                status rollup across every lab.
                            </p>
                        </div>

                        <button type="button" className="add-submit-button" onClick={handleSave} disabled={saving}>
                            {saving ? 'Saving...' : 'Save'}
                        </button>
                    </form>

                    <Toaster position='bottom-center' />
                </div>
            </div>
        </div>
    );
}

export default Settings;

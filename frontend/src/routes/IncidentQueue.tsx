import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';
import { pageShell, card, tableWrap, table, thead, thCls, tbodyDivide, tdCls, h2 } from '../styles/ui';

interface IncidentQueueItem {
    id: string;
    title: string;
    createdAt: string;
    equipment: { id: string; name: string; labId: string; lab: { name: string } };
    user: { id: string; email: string; fullName?: string | null };
}

function IncidentQueue() {
    const [incidents, setIncidents] = useState<IncidentQueueItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        document.title = 'Incident Queue';
        setLoading(true);
        apiClient.get<IncidentQueueItem[]>('/api/incidentReport')
            .then(res => {
                setIncidents(res.data);
                setError(null);
            })
            .catch(err => {
                console.error(err);
                setError('Failed to load incident reports.');
            })
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-4">
                <div className={card}>
                    <h2 className={h2}>Incident Queue</h2>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center text-gray-500 py-12">Loading incidents...</div>
                ) : error ? (
                    <div className="flex items-center justify-center text-red-600 py-12">{error}</div>
                ) : (
                    <div className={`${card} ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th className={thCls}>Title</th>
                                    <th className={thCls}>Equipment</th>
                                    <th className={thCls}>Lab</th>
                                    <th className={thCls}>Reported By</th>
                                    <th className={thCls}>Reported</th>
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                {incidents.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className={`${tdCls} italic text-gray-400`}>No incident reports yet.</td>
                                    </tr>
                                ) : (
                                    incidents.map((incident) => (
                                        <tr key={incident.id}>
                                            <td className={tdCls}><Link to={`/incidentInfo/${incident.id}`} className="text-indigo-600 hover:text-indigo-700 font-medium">{incident.title}</Link></td>
                                            <td className={tdCls}><Link to={`/equipment/${incident.equipment.id}`} className="text-indigo-600 hover:text-indigo-700">{incident.equipment.name}</Link></td>
                                            <td className={tdCls}><Link to={`/labs/${incident.equipment.labId}`} className="text-indigo-600 hover:text-indigo-700">{incident.equipment.lab.name}</Link></td>
                                            <td className={tdCls}>{incident.user.fullName || incident.user.email}</td>
                                            <td className={`${tdCls} text-gray-500`}>{new Date(incident.createdAt).toLocaleDateString()}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default IncidentQueue;
